// Players: HTML5 <video> for direct HTTP/HLS streams (webOS plays HLS natively) with our own controls and
// subtitles, and the VidAPI embed (iframe) mode. Both save progress to the store (= synced "Continue watching").
(function () {
  var Player = {};
  var st = null; // current session

  function entry(pos, dur) {
    var s = st.ctx;
    return { metaId: s.metaId, type: s.type, videoId: s.videoId, name: s.title, poster: s.poster, background: s.background,
      thumb: s.thumb, season: s.season, episode: s.episode, epLabel: s.subtitle, pos: pos, dur: dur, source: s.source };
  }
  function save(force) {
    if (!st || !st.pos) return;
    if (!force && Math.abs(st.pos - (st.lastSave || 0)) < 20) return;
    st.lastSave = st.pos;
    Store.saveProgress(entry(st.pos, st.dur || 0));
  }
  function close() {
    if (!st) return;
    save(true);
    if (st.video) { try { st.video.pause(); st.video.removeAttribute('src'); st.video.load(); } catch (e) {} }
    clearInterval(st.timer); clearTimeout(st.hideT);
    window.removeEventListener('message', st.onMsg || function () {});
    window.removeEventListener('blur', st.onBlur || function () {});
    if (st.onUnload) window.removeEventListener('beforeunload', st.onUnload);
    if (st.oldOpen) window.open = st.oldOpen;
    var el = $('#player'); if (el) el.parentNode.removeChild(el);
    var done = st.onClose; st = null; Nav.handler = null;
    if (done) done();
  }
  Player.close = close;
  Player.active = function () { return !!st; };

  // ctx: { metaId, type, videoId, title, subtitle, poster, background, season, episode, startAt, source, next() }
  Player.playDirect = function (stream, ctx, onClose) {
    if (st) close();
    var urls = [stream.url].concat(stream.fallbacks || []).map(safeUrl).filter(Boolean);
    if (!urls.length) { toast(t('playFail')); return; }
    var root = document.createElement('div');
    root.id = 'player';
    root.innerHTML = '<video id="vid" autoplay preload="auto"></video>' +
      '<div class="sub-line" id="subLine"></div>' +
      '<div class="pl-spin" id="plSpin"><div class="spinner"></div></div>' +
      '<div class="pl-ui" id="plUi">' +
        '<div class="pl-top"><div class="pl-title">' + esc(ctx.title) + '</div><div class="pl-sub">' + esc(ctx.subtitle || stream.addon || '') + '</div></div>' +
        '<div class="pl-bottom">' +
          '<div class="pl-bar f" id="plBar" dir="ltr"><div class="pl-buf" id="plBuf"></div><div class="pl-fill" id="plFill"></div><div class="pl-knob" id="plKnob"></div></div>' +
          '<div class="pl-times" dir="ltr"><span id="plCur">0:00</span><span id="plDur">0:00</span></div>' +
          '<div class="pl-btns" dir="ltr">' +
            '<button class="pbtn f" id="bBack10" title="-10">' + ICON.back10 + '</button>' +
            '<button class="pbtn big f" id="bPlay">' + ICON.pause + '</button>' +
            '<button class="pbtn f" id="bFwd10" title="+10">' + ICON.fwd10 + '</button>' +
            '<button class="pbtn wide f" id="bSubs">' + ICON.cc + '<span id="subLbl">' + esc(t('subtitles')) + '</span></button>' +
            (ctx.next ? '<button class="pbtn wide f" id="bNext">' + ICON.next + '<span>' + esc(t('nextEp')) + '</span></button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    var v = $('#vid');
    st = { ctx: ctx, video: v, urls: urls, ui: 0, pos: 0, dur: 0, subs: [], cues: [], subIdx: -1, onClose: onClose, offset: 0 };
    ctx.source = { url: urls[0], addon: stream.addon || '' };
    var urlI = 0;
    v.src = urls[0];
    v.addEventListener('loadedmetadata', function () {
      st && (st.dur = v.duration || 0);
      if (st && ctx.startAt > 5 && (!v.duration || ctx.startAt < v.duration - 30)) v.currentTime = ctx.startAt;
    });
    v.addEventListener('waiting', function () { $('#plSpin').style.display = 'flex'; });
    v.addEventListener('playing', function () { $('#plSpin').style.display = 'none'; $('#bPlay').innerHTML = ICON.pause; });
    v.addEventListener('pause', function () { if (st) { $('#bPlay').innerHTML = ICON.play; showUi(); save(true); } });
    v.addEventListener('error', function () {
      if (!st) return;
      urlI++;
      if (urlI < urls.length) { toast(t('tryNext')); v.src = urls[urlI]; ctx.source.url = urls[urlI]; v.play(); }
      else { toast(t('playFail')); close(); }
    });
    v.addEventListener('ended', function () {
      if (!st) return;
      st.pos = st.dur; save(true);
      if (ctx.next && Store.get().settings.autoNext) { var n = ctx.next; close(); n(); } else close();
    });
    v.addEventListener('timeupdate', function () {
      if (!st) return;
      st.pos = v.currentTime; st.dur = v.duration || st.dur;
      renderBar(); renderSub(); save(false);
    });
    v.addEventListener('progress', function () {
      try { if (v.buffered.length && v.duration) $('#plBuf').style.width = (v.buffered.end(v.buffered.length - 1) / v.duration * 100) + '%'; } catch (e) {}
    });

    $('#bPlay').onclick = toggle;
    $('#bBack10').onclick = function () { seek(-10); };
    $('#bFwd10').onclick = function () { seek(10); };
    $('#bSubs').onclick = pickSubs;
    if (ctx.next) $('#bNext').onclick = function () { var n = ctx.next; close(); n(); };
    $('#plBar').onclick = toggle;
    $('#plBar').addEventListener('mousedown', function (e) {
      var r = this.getBoundingClientRect(); if (v.duration) v.currentTime = (e.clientX - r.left) / r.width * v.duration;
    });
    root.addEventListener('mousemove', showUi);

    Nav.handler = function (e, kind) {
      if (!st) return false;
      if ($('.modal')) return false; // subtitle picker handles its own keys
      var k = e.keyCode, K = Nav.KEY;
      if (kind === 'back') { if (st.ui && !v.paused) { hideUi(); return true; } close(); return true; }
      if (k === K.PLAY) { v.play(); showUi(); return true; }
      if (k === K.PAUSE) { v.pause(); return true; }
      if (k === K.PLAYPAUSE) { toggle(); return true; }
      if (k === K.STOP) { close(); return true; }
      if (k === K.FF) { seek(30); return true; }
      if (k === K.REW) { seek(-30); return true; }
      if (!st.ui) { // controls hidden: arrows seek, OK pauses, up/down reveal controls
        if (k === K.LEFT) { seek(-10); return true; }
        if (k === K.RIGHT) { seek(10); return true; }
        if (k === K.OK) { toggle(); return true; }
        if (k === K.UP || k === K.DOWN) { showUi(); return true; }
        return false;
      }
      showUi();
      var cur = Nav.current();
      if (cur && cur.id === 'plBar' && (k === K.LEFT || k === K.RIGHT)) { seek(k === K.RIGHT ? 10 : -10); return true; }
      return false;
    };
    showUi(); Nav.focus($('#bPlay'));
    loadSubs();
  };

  function toggle() { if (!st) return; var v = st.video; if (v.paused) v.play(); else v.pause(); showUi(); }
  function seek(d) {
    var v = st.video; if (!v.duration) return;
    v.currentTime = Math.max(0, Math.min(v.duration - 1, v.currentTime + d));
    flash((d > 0 ? '+' : '−') + Math.abs(d)); renderBar();
  }
  function flash(txt) {
    var el = $('#plFlash'); if (!el) { el = document.createElement('div'); el.id = 'plFlash'; el.className = 'pl-flash'; $('#player').appendChild(el); }
    el.textContent = txt; el.className = 'pl-flash show'; clearTimeout(el._t); el._t = setTimeout(function () { el.className = 'pl-flash'; }, 700);
  }
  function renderBar() {
    if (!st) return; var v = st.video, d = v.duration || 0, p = d ? v.currentTime / d * 100 : 0;
    $('#plFill').style.width = p + '%'; $('#plKnob').style.left = p + '%';
    $('#plCur').textContent = fmtTime(v.currentTime); $('#plDur').textContent = fmtTime(d);
  }
  function showUi() {
    if (!st) return; st.ui = 1; $('#plUi').className = 'pl-ui on'; $('#player').classList.add('ui');
    clearTimeout(st.hideT);
    st.hideT = setTimeout(function () { if (st && !st.video.paused && !$('.modal')) hideUi(); }, 5000);
  }
  function hideUi() { if (!st) return; st.ui = 0; $('#plUi').className = 'pl-ui'; $('#player').classList.remove('ui'); }

  // ---- subtitles from add-ons, language preselected from settings (same subLang/subFallback as the phone) ----
  function loadSubs() {
    var c = st.ctx, set = Store.get().settings;
    var langs = [set.subLang, set.subFallback].map(function (l) { var x = CONTENT_LANGS.filter(function (y) { return y[0] === l; })[0]; return x ? [x[0], x[2]] : null; }).filter(Boolean);
    var my = st;
    Addons.getSubtitles(c.type, c.videoId || c.metaId, Store.get().addons, langs).then(function (subs) {
      if (st !== my) return;
      st.subs = subs;
      if (!set.autoSubs || !subs.length) return;
      var pref = langs[0];
      var i = subs.findIndex ? subs.findIndex(function (s) { return pref && (s.lang === pref[0] || s.lang === pref[1]); }) : -1;
      if (i < 0 && langs[1]) i = subs.findIndex(function (s) { return s.lang === langs[1][0] || s.lang === langs[1][1]; });
      if (i >= 0) useSub(i);
    });
  }
  function useSub(i) {
    st.subIdx = i; st.cues = []; $('#subLine').textContent = '';
    if (i < 0) { $('#subLbl').textContent = t('subsOff'); return; }
    var s = st.subs[i], my = st;
    $('#subLbl').textContent = langName(s.lang);
    Addons.getText(s.url).then(function (txt) { if (st === my && st.subIdx === i) st.cues = parseSubs(txt); }, function () { toast(t('error')); });
  }
  function langName(code) {
    var x = CONTENT_LANGS.filter(function (y) { return y[0] === code || y[2] === code; })[0];
    return x ? x[1] : String(code || '?');
  }
  function renderSub() {
    var t0 = st.video.currentTime + st.offset, line = '';
    for (var i = 0; i < st.cues.length; i++) { var c = st.cues[i]; if (t0 >= c.s && t0 <= c.e) { line = c.text; break; } if (c.s > t0) break; }
    var el = $('#subLine'); if (el._l !== line) { el._l = line; el.textContent = line; }
  }
  function pickSubs() {
    var items = [{ label: t('subsOff'), i: -1 }].concat(st.subs.slice(0, 40).map(function (s, i) { return { label: langName(s.lang) + ' · ' + (s.addon || ''), i: i }; }));
    App.modalList(t('subtitles'), items.map(function (x) { return { label: x.label, on: x.i === st.subIdx, run: function () { useSub(x.i); } }; }));
  }

  // ---- VidAPI embed ----
  // Embedded web player (VidAPI / Vidora / BingeAPI / Viduki). The URL is built by Addons.EMBEDS.
  Player.playEmbed = function (prov, ctx, onClose) {
    if (st) close();
    var url = prov && prov.build({ type: ctx.type, imdb: /^tt\d+$/.test(ctx.metaId) ? ctx.metaId : null, tmdb: ctx.tmdb, season: ctx.season, episode: ctx.episode,
      lang: Store.get().settings.subLang || 'ar', startAt: ctx.startAt || 0 });
    if (!url) { toast(t('playFail')); return; }
    var root = document.createElement('div');
    root.id = 'player';
    // No sandbox: these providers refuse to load in a sandboxed frame (the phone WebView runs them unsandboxed too).
    // Guards instead: origin-checked messages, origin-only referrer, a beforeunload guard and no window.open.
    root.innerHTML = '<iframe id="vaFrame" src="' + esc(url) + '" allow="autoplay; fullscreen; encrypted-media" allowfullscreen referrerpolicy="origin"></iframe>' +
      '<button class="va-back f" id="vaBack">' + ICON.arrow + '<span>' + esc(t('back')) + '</span></button>';
    document.body.appendChild(root);
    ctx.source = { embed: prov.id };
    st = { ctx: ctx, pos: ctx.startAt || 0, dur: 0, onClose: onClose };
    var bDur = 0, seeked = !(prov.seekCmd && ctx.startAt > 0);
    function prog(pos, dur, status) {
      pos = Number(pos); dur = Number(dur);
      if (pos >= 0) { st.pos = pos; if (dur > 0) st.dur = dur; save(false); }
      if (status === 'paused' || status === 'pause' || status === 'ended' || status === 'completed') save(true);
      if (st.embedDraw) st.embedDraw(status);
    }
    st.onMsg = function (e) {
      if (!st || !prov.host.test(e.origin || '')) return;
      var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
      if (!d || typeof d !== 'object') return;
      if (d.type === 'PLAYER_EVENT' && d.data) { // VidAPI {player_*} and Vidora {event,currentTime,duration}
        var x = d.data;
        prog(x.player_progress != null ? x.player_progress : x.currentTime, x.player_duration != null ? x.player_duration : x.duration, x.player_status || x.event);
        return;
      }
      if (d.source === 'bingeapi_player') {
        if (d.event === 'duration' && d.info > 0) { bDur = Number(d.info); return; }
        if (d.event === 'time') {
          if (!seeked) { seeked = true; try { e.source.postMessage({ source: 'bingeapi_player_command', command: 'seek', value: Math.floor(ctx.startAt) }, e.origin); } catch (x2) {} }
          prog(d.info, bDur); return;
        }
        if (d.event === 'pause' || d.event === 'ended' || d.event === 'play') prog(st.pos, bDur, d.event);
        if (d.event === 'seek') prog(d.info, bDur);
        return;
      }
      if (d.type === 'viduki:all-servers-failed') { toast(t('embedFail', { p: prov.name })); return; }
      if (d.type === 'MEDIA_DATA' && d.data && typeof d.data === 'object') { // Viduki / Vidora snapshot
        var best = null;
        (function walk(o, depth) {
          if (!o || typeof o !== 'object' || depth > 5) return;
          if (o.progress && typeof o.progress === 'object' && o.progress.duration > 0) {
            var lu = Number(o.last_updated) || 0;
            if (!best || lu >= best.lu) best = { lu: lu, t: Number(o.progress.watched) || 0, d: Number(o.progress.duration) };
          }
          for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) walk(o[k], depth + 1);
        })(d.data, 0);
        if (best) prog(best.t, best.d);
      }
    };
    window.addEventListener('message', st.onMsg);
    st.onUnload = function (e) { e.preventDefault(); e.returnValue = ''; return ''; };
    window.addEventListener('beforeunload', st.onUnload);
    st.oldOpen = window.open; window.open = function () { return null; };
    // If the pointer clicks into the player, the iframe takes key focus (and the Back key with it).
    st.onBlur = function () { setTimeout(function () { try { window.focus(); } catch (e) {} }, 2500); };
    window.addEventListener('blur', st.onBlur);
    $('#vaBack').onclick = close;

    // ---- our own D-pad bar over the embed. Cross-origin iframe controls cannot get D-pad focus, so we keep focus
    // here and drive the player through what each provider documents:
    //  BingeAPI: postMessage commands play/pause/toggle/seek (bingeapi.com/docs).
    //  Vidora / VidAPI: no command API; seeking reloads the player at the new time with their documented start
    //    parameter (startAt / resumeAt). Pause/subtitles: not available from outside.
    //  Viduki: no command API and no start parameter; only the pointer works inside its player.
    var canCmd = !!prov.seekCmd, canReload = prov.id === 'vidora' || prov.id === 'vidapi';
    var playing = true, pending = null, pendT = null, hideT = null;
    var ui = document.createElement('div'); ui.className = 'pl-ui'; ui.id = 'eUi';
    ui.innerHTML = '<div class="pl-top"><div class="pl-title">' + esc(ctx.title) + '</div><div class="pl-sub">' + esc((ctx.subtitle ? ctx.subtitle + ' · ' : '') + prov.name) + '</div></div>' +
      '<div class="pl-bottom">' +
        '<div class="pl-bar f" id="eBar" dir="ltr"><div class="pl-fill" id="eFill"></div><div class="pl-knob" id="eKnob"></div></div>' +
        '<div class="pl-times" dir="ltr"><span id="eCur">0:00</span><span id="eDur">--:--</span></div>' +
        '<div class="pl-btns" dir="ltr">' +
          '<button class="pbtn f" id="eB10">' + ICON.back10 + '</button>' +
          (canCmd ? '<button class="pbtn big f" id="ePlay">' + ICON.pause + '</button>' : '') +
          '<button class="pbtn f" id="eF10">' + ICON.fwd10 + '</button>' +
          '<button class="pbtn wide f" id="eSubs">' + ICON.cc + '<span>' + esc(t('subtitles')) + '</span></button>' +
        '</div></div>';
    root.appendChild(ui);
    function frameWin() { var f = $('#vaFrame'); return f && f.contentWindow; }
    function cmd(command, value) { var w = frameWin(); if (w) try { w.postMessage({ source: 'bingeapi_player_command', command: command, value: value }, '*'); } catch (x) {} }
    function draw() {
      var pos = pending != null ? pending : st.pos, d = st.dur;
      $('#eCur').textContent = fmtTime(pos); $('#eDur').textContent = d > 0 ? fmtTime(d) : '--:--';
      var pc = d > 0 ? Math.max(0, Math.min(100, pos / d * 100)) : 0;
      $('#eFill').style.width = pc + '%'; $('#eKnob').style.left = pc + '%';
    }
    function showUi() {
      if (!st) return; ui.classList.add('on'); draw();
      clearTimeout(hideT); hideT = setTimeout(hideUi, 5000);
      var cur = Nav.current(); if (!cur || !ui.contains(cur)) Nav.focus(canCmd ? $('#ePlay') : $('#eF10'));
    }
    // hidden = pointer-events off, so Magic Remote clicks go straight into the provider's player
    function hideUi() { if (!st) return; ui.classList.remove('on'); Nav.focus($('#vaBack')); }
    function seekTo(sec) {
      if (!canCmd && !canReload) { toast(t('embedNoCtl', { p: prov.name })); return; }
      sec = Math.max(0, st.dur > 0 ? Math.min(st.dur - 5, sec) : sec);
      pending = sec; draw(); clearTimeout(pendT);
      pendT = setTimeout(function () { // short delay so repeated presses add up into one seek
        if (!st) return; var to = pending; pending = null; st.pos = to; save(true);
        if (canCmd) cmd('seek', Math.floor(to));
        else { var u = prov.build({ type: ctx.type, imdb: /^tt\d+$/.test(ctx.metaId) ? ctx.metaId : null, tmdb: ctx.tmdb, season: ctx.season, episode: ctx.episode, lang: Store.get().settings.subLang || 'ar', startAt: to });
          if (u) $('#vaFrame').src = u; }
        draw();
      }, 900);
    }
    function nudge(s) { seekTo((pending != null ? pending : st.pos) + s); showUi(); }
    function toggle() {
      if (!canCmd) { toast(t('embedNoPause', { p: prov.name })); return; }
      cmd(playing ? 'pause' : 'play'); playing = !playing; $('#ePlay').innerHTML = playing ? ICON.pause : ICON.play; showUi();
    }
    st.embedDraw = function (status) {
      if (status === 'pause' || status === 'paused') playing = false; else if (status === 'play' || status === 'playing') playing = true;
      var b = $('#ePlay'); if (b) b.innerHTML = playing ? ICON.pause : ICON.play;
      if (ui.classList.contains('on')) draw();
    };
    $('#eB10').onclick = function () { nudge(-10); };
    $('#eF10').onclick = function () { nudge(10); };
    if (canCmd) $('#ePlay').onclick = toggle;
    $('#eSubs').onclick = function () { hideUi(); toast(t('embedSubsHint')); };
    $('#eBar').onclick = function (ev) { // pointer click on our bar
      if (st.dur > 0 && ev && ev.clientX != null) { var r = this.getBoundingClientRect(); seekTo((ev.clientX - r.left) / r.width * st.dur); }
      showUi();
    };
    Nav.handler = function (e, kind) {
      if (kind === 'back') { if (ui.classList.contains('on')) { hideUi(); return true; } close(); return true; }
      var k = e.keyCode, on = ui.classList.contains('on'), cur = Nav.current();
      if (k === 415 || k === 19 || k === 179) { if (canCmd) { if (k === 415 && playing || k === 19 && !playing) return true; toggle(); } else toast(t('embedNoPause', { p: prov.name })); return true; }
      if (k === 417) { nudge(30); return true; }
      if (k === 412) { nudge(-30); return true; }
      if (k === 413) { close(); return true; }
      if (!on) {
        if (k === 13 || k === 40 || k === 38) { showUi(); return true; }
        if (k === 37 || k === 39) { nudge(k === 39 ? 10 : -10); return true; } // quick ±10 without opening the bar
        return false;
      }
      clearTimeout(hideT); hideT = setTimeout(hideUi, 5000);
      if (cur && cur.id === 'eBar' && (k === 37 || k === 39)) { nudge(k === 39 ? 10 : -10); return true; }
      if (cur && cur.id === 'eBar' && k === 13) return true;
      return false;
    };
    Nav.focus($('#vaBack'));
  };
  Player.playVidApi = function (ctx, onClose) { Player.playEmbed(Addons.embedById('vidapi'), ctx, onClose); };

  var ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    back10: '<svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/><text x="12" y="16.5" font-size="6.5" text-anchor="middle" font-weight="700">10</text></svg>',
    fwd10: '<svg viewBox="0 0 24 24"><path d="M12 5V1l5 5-5 5V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16.5" font-size="6.5" text-anchor="middle" font-weight="700">10</text></svg>',
    cc: '<svg viewBox="0 0 24 24"><path d="M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1zm7 0h-1.5v-.5h-2v3h2V13H18v1a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>'
  };
  Player.ICON = ICON;
  window.Player = Player; bootStep('4 player.js');
})();
