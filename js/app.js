// Sahra TV — screens and routing. Layout follows the Android TV build (M TV 1.5): a side rail on the start edge
// (right in Arabic) with Home / Search / My List / Add-ons / Settings, a full-width hero and poster rows,
// a title page with seasons and episodes, and a sources list before playback.
(function () {
  var APP_VERSION = '1.0.3';
  var app = document.getElementById('app');
  var stack = [];
  var A = Sync.assign;
  var heroTimer = null;

  var ICONS = {
    home: '<svg viewBox="0 0 24 24"><path d="M12 3 2 12h3v8h6v-6h2v6h6v-8h3z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z"/></svg>',
    addons: '<svg viewBox="0 0 24 24"><path d="M20.5 11H19V7a2 2 0 0 0-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4a2 2 0 0 0-2 2v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0V22H17a2 2 0 0 0 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z"/></svg>',
    settings: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.3 7.3 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.3 7.3 0 0 0 1.7 1L11 21h4l.4-2.9a7.3 7.3 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 17.3 18.2 21l-1.6-7L22 9.2l-7.2-.6L12 2 9.2 8.6 2 9.2 7.5 14l-1.7 7z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path d="M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9z"/></svg>'
  };
  var AVATAR = { planet: '🪐', rocket: '🚀', moon: '🌙', flash: '⚡', leaf: '🍃', paw: '🐾', 'game-controller': '🎮', 'musical-notes': '🎵', happy: '😊', star: '⭐', football: '⚽', film: '🎬' };
  // «س» + play mark, drawn from the same paths as the phone intro (src/components/Intro.js)
  var LOGO = '<svg class="logo" viewBox="0 0 1024 1024"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF3B47"/><stop offset="1" stop-color="#B20710"/></linearGradient></defs>' +
    '<g transform="translate(-26 -38)"><path d="M790 280 V420 Q790 480 735 480 Q680 480 680 420 V360 V420 Q680 480 625 480 Q570 480 570 420 V330 V430 Q570 500 500 500 H450 C240 500 230 820 430 820 C580 820 640 740 640 640" fill="none" stroke="url(#lg)" stroke-width="70" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M395 600 Q395 580 412 590 L490 640 Q505 652 490 664 L412 714 Q395 724 395 704 Z" fill="#fff"/></g></svg>';

  // ---------- routing ----------
  function go(name, params, replace) {
    var cur = stack[stack.length - 1];
    if (cur) { var f = Nav.current(); cur.focusKey = f ? f.getAttribute('data-k') : null; }
    if (replace) stack.pop();
    stack.push({ name: name, params: params || {} });
    render();
  }
  function back() {
    if ($('.modal')) { closeModal(); return; }
    if (stack.length > 1) { stack.pop(); render(true); return; }
    var top = stack[0];
    if (top && top.name !== 'home' && top.name !== 'profiles') { stack = [{ name: 'home', params: {} }]; render(); return; }
    confirmExit();
  }
  Nav.onBack = back;
  function render(restore) {
    clearInterval(heroTimer); Nav.handler = null;
    var e = stack[stack.length - 1];
    var fn = SCREENS[e.name];
    fn(e.params);
    var k = restore && e.focusKey ? $('[data-k="' + e.focusKey.replace(/"/g, '') + '"]') : null;
    if (k) Nav.focus(k); else Nav.first(e.params.focus || ($('.content .f') ? '.content .f' : null));
  }

  // ---------- shell with the side rail (same tabs as the Android TV build, plus Search) ----------
  var TABS = [['home', 'tabHome'], ['search', 'tabSearch'], ['list', 'tabList'], ['addons', 'tabAddons'], ['settings', 'settings']];
  function shell(active, inner) {
    var p = Store.profile();
    var rail = '<nav class="rail"><div class="rail-logo">' + LOGO + '</div><div class="rail-items">' +
      TABS.map(function (tb) {
        return '<button class="rail-btn f' + (tb[0] === active ? ' sel' : '') + '" data-k="tab-' + tb[0] + '" data-tab="' + tb[0] + '">' + ICONS[tb[0]] + '<span>' + esc(t(tb[1])) + '</span></button>';
      }).join('') + '</div>' +
      (p ? '<button class="rail-avatar f" data-k="tab-profile" style="background:' + esc(p.color) + '">' + (AVATAR[p.icon] || '🙂') + '</button>' : '') + '</nav>';
    app.innerHTML = '<div class="shell">' + rail + '<main class="content">' + inner + '</main></div>';
    $$('.rail-btn').forEach(function (b) {
      b.onclick = function () { var tab = b.getAttribute('data-tab'); if (tab !== active) { stack = [{ name: tab, params: {} }]; render(); } };
    });
    var av = $('.rail-avatar'); if (av) av.onclick = function () { stack = [{ name: 'profiles', params: {} }]; render(); };
  }

  // ---------- cards ----------
  function posterCard(m, k, prog) {
    var img = tvImg(m.poster);
    return '<button class="card poster f" data-k="' + esc(k) + '" data-id="' + esc(m.id) + '" data-type="' + esc(m.type || 'movie') + '">' +
      (img ? '<img loading="lazy" decoding="async" src="' + esc(img) + '" alt="">' : '<div class="ph">' + esc(m.name) + '</div>') +
      (prog != null ? '<div class="prog"><i style="width:' + Math.max(3, Math.min(100, prog * 100)) + '%"></i></div>' : '') +
      '<div class="cap">' + esc(m.name) + '</div></button>';
  }
  function wideCard(p, k) {
    var img = safeUrl(p.thumb) || safeUrl(p.background) || safeUrl(p.poster);
    var prog = p.dur ? p.pos / p.dur : 0;
    return '<button class="card wide f" data-k="' + esc(k) + '" data-cw="' + esc(p.metaId) + '">' +
      (img ? '<img loading="lazy" decoding="async" src="' + esc(img) + '" alt="">' : '<div class="ph">' + esc(p.name) + '</div>') +
      '<div class="wide-shade"></div><div class="wide-txt"><b>' + esc(p.name) + '</b><span>' + esc(p.epLabel || '') + '</span></div>' +
      '<div class="prog"><i style="width:' + Math.max(3, Math.min(100, prog * 100)) + '%"></i></div></button>';
  }
  function row(title, id, body) {
    return '<section class="row" id="' + id + '"><h2>' + esc(title) + '</h2><div class="track">' + (body || skeleton()) + '</div></section>';
  }
  function skeleton() { var s = ''; for (var i = 0; i < 7; i++) s += '<div class="card poster skel"></div>'; return s; }
  function bindCards(root) {
    $$('.card[data-id]', root).forEach(function (c) {
      c.onclick = function () { go('title', { type: c.getAttribute('data-type'), id: c.getAttribute('data-id') }); };
    });
  }

  // ---------- profiles ----------
  function screenProfiles() {
    var s = Store.get();
    app.innerHTML = '<div class="profiles"><div class="prof-logo">' + LOGO + '<span>' + esc(t('appName')) + '</span></div>' +
      '<h1>' + esc(t('whoWatching')) + '</h1><div class="prof-grid">' +
      s.profiles.map(function (p, i) {
        return '<button class="prof f" data-k="prof-' + esc(p.id) + '" data-pid="' + esc(p.id) + '"><div class="prof-av" style="background:' + esc(p.color) + '">' +
          (AVATAR[p.icon] || '🙂') + (p.pin ? '<i class="lock">' + ICONS.lock + '</i>' : '') + '</div><span>' + esc(p.name) + '</span>' +
          (p.kids ? '<em>' + esc(t('kidsBadge')) + '</em>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="prof-foot">' + (Cloud.user() ? esc(t('signedInAs', { e: Cloud.user().email })) : '<button class="btn ghost f" id="profSignIn">' + esc(t('signIn')) + '</button>') + '</div></div>';
    $$('.prof').forEach(function (b) {
      b.onclick = function () {
        var p = s.profiles.filter(function (x) { return x.id === b.getAttribute('data-pid'); })[0];
        var enter = function () { Store.selectProfile(p.id); stack = [{ name: 'home', params: {} }]; render(); };
        if (p.pin) pinModal(p, enter); else enter();
      };
    });
    var si = $('#profSignIn'); if (si) si.onclick = function () { signInModal(function () { render(); }); };
  }

  // ---------- home ----------
  var homeCache = { hero: null, rows: {} };
  function screenHome() {
    var s = Store.get(), prof = Store.profile();
    var cw = Object.keys(Store.pdata().progress || {}).map(function (k) { return Store.pdata().progress[k]; })
      .filter(function (p) { return p && p.dur && p.pos / p.dur < 0.95; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 20);
    var list = Store.pdata().list || [];
    var cats = Addons.catalogsOf(s.addons);
    var names = { 'movie:top': 'popularMovies', 'series:top': 'popularSeries', 'movie:imdbRating': 'featuredMovies', 'series:imdbRating': 'featuredSeries', 'movie:open': 'openMovies' };
    var rowsHtml = '';
    if (cw.length) rowsHtml += row(t('continueWatching'), 'r-cw', cw.map(function (p, i) { return wideCard(p, 'cw-' + i); }).join(''));
    if (list.length) rowsHtml += row(t('myList'), 'r-list', list.map(function (m, i) { return posterCard(m, 'ml-' + i); }).join(''));
    cats.forEach(function (c, i) {
      var nk = names[c.type + ':' + c.id];
      rowsHtml += row(nk ? t(nk) : (c.name + (c.addon.core ? '' : ' · ' + c.addon.manifest.name)), 'r-c' + i);
    });
    shell('home', '<div class="scroll home"><section class="hero" id="hero"></section>' + rowsHtml + '<div class="pad"></div></div>');
    $$('.card[data-cw]').forEach(function (c) {
      c.onclick = function () { var p = Store.pdata().progress[c.getAttribute('data-cw')]; if (p) resumeEntry(p); };
    });
    bindCards($('.home'));
    renderHero(homeCache.hero);
    cats.forEach(function (c, i) {
      var key = c.addon.transportUrl + ':' + c.type + ':' + c.id;
      var fill = function (metas) {
        var el = $('#r-c' + i + ' .track'); if (!el) return;
        metas = metas.filter(function (m) { return Addons.allowedFor(prof, m); }).slice(0, 30);
        if (!metas.length) { el.parentNode.style.display = 'none'; return; }
        var hadFocus = el.contains(Nav.current());
        el.innerHTML = metas.map(function (m, j) { return posterCard(m, 'c' + i + '-' + j); }).join('');
        bindCards(el);
        if (hadFocus) Nav.focus($('.f', el));
        if (c.type === 'movie' && c.id === 'top' && !homeCache.hero) { homeCache.hero = metas; renderHero(metas); }
      };
      if (homeCache.rows[key]) fill(homeCache.rows[key]);
      else Addons.fetchCatalog(c.addon, c.type, c.id, {}).then(function (m) { homeCache.rows[key] = m; fill(m); }, function () { fill([]); });
    });
  }
  function renderHero(metas) {
    var el = $('#hero'); if (!el) return;
    var list = (metas || []).filter(function (m) { return m.background; }).slice(0, 6);
    if (!list.length) { el.innerHTML = '<div class="hero-skel"></div>'; return; }
    var i = 0;
    function paint() {
      var m = list[i], had = el.contains(Nav.current()) ? Nav.current().id : null;
      var inL = Store.inList(m.id);
      el.innerHTML = '<div class="hero-bg" style="background-image:' + cssUrl(tvImg(m.background)) + '"></div><div class="hero-shade"></div>' +
        '<div class="hero-body">' +
          (safeUrl(m.logo) ? '<img class="hero-logo" src="' + esc(safeUrl(m.logo)) + '" alt="' + esc(m.name) + '">' : '<h1>' + esc(m.name) + '</h1>') +
          '<div class="meta-line">' + (m.imdbRating ? '<span class="rate">' + ICONS.star + esc(m.imdbRating) + '</span>' : '') +
            '<span>' + esc(m.releaseInfo || m.year || '') + '</span>' + ((m.genres || m.genre || []).slice(0, 3).map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('')) + '</div>' +
          '<p>' + esc((m.description || '').slice(0, 220)) + '</p>' +
          '<div class="btns"><button class="btn primary f" id="hPlay" data-k="hero-play">' + Player.ICON.play + esc(t('play')) + '</button>' +
          '<button class="btn glass f" id="hList" data-k="hero-list">' + (inL ? ICONS.check : ICONS.plus) + esc(inL ? t('added') : t('myList')) + '</button>' +
          '<button class="btn glass f" id="hInfo" data-k="hero-info">' + ICONS.info + esc(t('info')) + '</button></div>' +
        '</div><div class="dots">' + list.map(function (_, j) { return '<i class="' + (j === i ? 'on' : '') + '"></i>'; }).join('') + '</div>';
      $('#hPlay').onclick = function () { go('title', { type: m.type, id: m.id, autoplay: 1 }); };
      $('#hInfo').onclick = function () { go('title', { type: m.type, id: m.id }); };
      $('#hList').onclick = function () { Store.toggleList(m); paint(); Nav.focus($('#hList')); };
      if (had) Nav.focus($('#' + had), true);
    }
    paint();
    clearInterval(heroTimer);
    heroTimer = setInterval(function () { if (!$('#hero')) return clearInterval(heroTimer); if (Player.active() || $('.modal')) return; i = (i + 1) % list.length; paint(); }, 9000);
    // left/right on the hero buttons' edges moves between slides
    Nav.handler = function (e) {
      var cur = Nav.current(); if (!cur || !cur.closest('.hero')) return false;
      var k = e.keyCode, fwd = I18N.rtl() ? Nav.KEY.LEFT : Nav.KEY.RIGHT, bwd = I18N.rtl() ? Nav.KEY.RIGHT : Nav.KEY.LEFT;
      var btns = $$('.hero .btn'), idx = btns.indexOf(cur);
      if (k === fwd && idx === btns.length - 1) { i = (i + 1) % list.length; paint(); Nav.focus($('#hPlay')); return true; }
      if (k === bwd && idx === 0 && !I18N.rtl()) return false; // rail is on the left in LTR
      return false;
    };
    var cf = Nav.current(); if (!cf || cf.closest('.rail')) { if (!cf || stack[stack.length - 1].name === 'home' && !stack[stack.length - 1].focusKey) Nav.focus($('#hPlay')); }
  }

  // ---------- title ----------
  function screenTitle(p) {
    app.innerHTML = '<div class="title-page"><div class="center-load"><div class="spinner"></div></div></div>';
    Addons.getMeta(p.type, p.id, Store.get().addons).then(function (m) {
      if (stack[stack.length - 1].params !== p) return;
      drawTitle(m, p);
    }, function () { app.innerHTML = '<div class="title-page"><div class="center-load">' + esc(t('error')) + '<button class="btn primary f" id="retry">' + esc(t('retry')) + '</button></div></div>'; $('#retry').onclick = function () { render(); }; Nav.first(); });
  }
  function drawTitle(m, p) {
    var isSeries = m.type === 'series';
    var prog = Store.pdata().progress[m.id];
    var videos = (m.videos || []).filter(function (v) { return v.season != null; });
    var seasons = []; videos.forEach(function (v) { if (seasons.indexOf(v.season) < 0) seasons.push(v.season); });
    seasons.sort(function (a, b) { return (a === 0 ? 999 : a) - (b === 0 ? 999 : b); });
    var season = p.season != null ? p.season : (prog && prog.season != null ? prog.season : (seasons.filter(function (s) { return s > 0; })[0] || seasons[0]));
    var inL = Store.inList(m.id);
    var canResume = prog && prog.dur && prog.pos / prog.dur < 0.95 && prog.pos > 30;
    var playLabel = canResume ? t('resume') + (isSeries && prog.epLabel ? ' · ' + prog.epLabel : '') : t('play');
    app.innerHTML = '<div class="title-page scroll">' +
      '<div class="t-bg" style="background-image:' + cssUrl(tvImg(m.background || m.poster)) + '"></div><div class="t-shade"></div>' +
      '<div class="t-body">' +
        (safeUrl(m.logo) ? '<img class="t-logo" src="' + esc(safeUrl(m.logo)) + '" alt="' + esc(m.name) + '">' : '<h1>' + esc(m.name) + '</h1>') +
        '<div class="meta-line">' + (m.imdbRating ? '<span class="rate">' + ICONS.star + esc(m.imdbRating) + '</span>' : '') + '<span>' + esc(m.releaseInfo || m.year || '') + '</span>' +
          (m.runtime ? '<span>' + esc(m.runtime) + '</span>' : '') + ((m.genres || m.genre || []).slice(0, 4).map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('')) + '</div>' +
        '<p class="t-desc">' + esc(m.description || '') + '</p>' +
        ((m.cast || []).length ? '<p class="t-cast"><b>' + esc(t('cast')) + ':</b> ' + esc((m.cast || []).slice(0, 5).join('، ')) + '</p>' : '') +
        (canResume ? '<div class="t-prog"><i style="width:' + (prog.pos / prog.dur * 100) + '%"></i></div>' : '') +
        '<div class="btns"><button class="btn primary f" id="tPlay" data-k="t-play">' + Player.ICON.play + esc(playLabel) + '</button>' +
        '<button class="btn glass f" id="tList" data-k="t-list">' + (inL ? ICONS.check : ICONS.plus) + esc(inL ? t('added') : t('myList')) + '</button></div>' +
      '</div>' +
      (isSeries && seasons.length ? '<section class="eps"><div class="seasons track">' + seasons.map(function (s) {
        return '<button class="chip f' + (s === season ? ' sel' : '') + '" data-k="se-' + s + '" data-s="' + s + '">' + esc(s === 0 ? t('specials') : t('season', { n: s })) + '</button>';
      }).join('') + '</div><div class="row"><div class="track" id="epTrack">' + videos.filter(function (v) { return v.season === season; }).sort(function (a, b) { return a.episode - b.episode; }).map(function (v) {
        var w = (Store.pdata().watched || {})[v.id]; var pr = w && w.dur ? w.pos / w.dur : null;
        return '<button class="card ep f" data-k="ep-' + esc(v.id) + '" data-vid="' + esc(v.id) + '">' +
          (safeUrl(v.thumbnail) ? '<img loading="lazy" decoding="async" src="' + esc(safeUrl(v.thumbnail)) + '" alt="">' : '<div class="ph"></div>') +
          '<div class="ep-n">' + esc(t('episode', { n: v.episode })) + '</div><div class="ep-t">' + esc(v.name || v.title || '') + '</div>' +
          (pr != null ? '<div class="prog"><i style="width:' + Math.max(3, pr * 100) + '%"></i></div>' : '') + '</button>';
      }).join('') + '</div></div></section>' : '') +
      '<div class="pad"></div></div>';
    var epOf = function (id) { return videos.filter(function (v) { return v.id === id; })[0]; };
    $('#tList').onclick = function () { Store.toggleList(m); var f = Nav.current(); drawTitle(m, A(p, { season: season })); Nav.focus($('#tList')); };
    $('#tPlay').onclick = function () {
      if (!isSeries) return chooseAndPlay(m, null, canResume ? prog.pos : 0);
      var v = canResume ? epOf(prog.videoId) : null;
      if (!v) v = videos.filter(function (x) { return x.season === season; }).sort(function (a, b) { return a.episode - b.episode; })[0];
      if (v) chooseAndPlay(m, v, canResume && v.id === prog.videoId ? prog.pos : 0);
    };
    $$('.chip[data-s]').forEach(function (c) { c.onclick = function () { var s = +c.getAttribute('data-s'); p.season = s; drawTitle(m, p); Nav.focus($('[data-k="se-' + s + '"]')); }; });
    $$('.card[data-vid]').forEach(function (c) {
      c.onclick = function () { var v = epOf(c.getAttribute('data-vid')); var w = (Store.pdata().watched || {})[v.id]; chooseAndPlay(m, v, w && w.dur && w.pos / w.dur < 0.95 ? w.pos : 0); };
    });
    stack[stack.length - 1].meta = m;
    Nav.focus($('#tPlay'));
    if (p.autoplay) { p.autoplay = 0; $('#tPlay').click(); }
  }

  // ---------- sources & playback ----------
  function ctxFor(m, v, startAt) {
    var videos = (m.videos || []).filter(function (x) { return x.season != null; }).sort(function (a, b) { return a.season - b.season || a.episode - b.episode; });
    var nextV = null;
    if (v) { var i = videos.indexOf(v); nextV = i >= 0 ? videos.slice(i + 1).filter(function (x) { return x.season > 0 || v.season === 0; })[0] : null; }
    return { metaId: m.id, type: m.type, videoId: v ? v.id : m.id, title: m.name, subtitle: v ? t('season', { n: v.season }) + ' · ' + t('episode', { n: v.episode }) + (v.name ? ' — ' + v.name : '') : '',
      tmdb: m.moviedb_id ? String(m.moviedb_id) : (/^tmdb:\d+$/.test(m.id) ? m.id.slice(5) : undefined), poster: m.poster, background: m.background, thumb: v ? v.thumbnail : undefined, season: v ? v.season : undefined, episode: v ? v.episode : undefined,
      startAt: Store.get().settings.resume === false ? 0 : (startAt || 0),
      next: nextV ? function () { chooseAndPlay(m, nextV, 0, true); } : null };
  }
  function onPlayerClose() { var e = stack[stack.length - 1]; if (e && e.name === 'title' && e.meta) { drawTitle(e.meta, e.params); } else render(true); }
  function chooseAndPlay(m, v, startAt, auto) {
    // Always show the source picker first; he chooses manually.
    sourcesModal(m, v, ctxFor(m, v, startAt), auto);
  }
  function resumeEntry(pe) {
    go('title', { type: pe.type, id: pe.metaId });
    // the title page opens; the user presses Resume (keeps the source choice explicit)
  }
  function sourcesModal(m, v, ctx, auto) {
    var id = v ? v.id : m.id;
    var lastSrc = (Store.pdata().watched || {})[id];
    openModal('<div class="sheet sources"><h2>' + esc(t('sources')) + '</h2><div class="src-sub">' + esc(ctx.title + (ctx.subtitle ? ' · ' + ctx.subtitle : '')) + '</div>' +
      '<div class="src-list scroll" id="srcList"><div class="src-wait"><div class="spinner"></div>' + esc(t('fetchingSources')) + '</div></div></div>');
    var tv = Store.tv(), embCtx = { type: ctx.type, imdb: /^tt\d+$/.test(m.id) ? m.id : null, tmdb: ctx.tmdb, season: ctx.season, episode: ctx.episode, lang: 'ar' };
    var embeds = Addons.EMBEDS.filter(function (p) { return (!p.optIn || tv.vidapiOn) && p.build(embCtx); });
    // last used provider first (trivial "remember last choice")
    embeds.sort(function (a, b) { return (b.id === tv.lastEmbed) - (a.id === tv.lastEmbed); });
    var vidapiBtn = embeds.map(function (p) {
      return '<button class="src f vidapi" data-k="emb-' + p.id + '" data-emb="' + p.id + '"><b>' + esc(p.name) + (p.id === tv.lastEmbed ? ' <small>' + esc(t('lastUsed')) + '</small>' : '') + '</b><span>' + esc(t('embedHint')) + '</span></button>';
    }).join('');
    var draw = function (list, done) {
      var box = $('#srcList'); if (!box) return;
      var had = Nav.current() ? Nav.current().getAttribute('data-k') : null;
      list = list.slice().sort(function (a, b) { return Addons.streamQuality(b) - Addons.streamQuality(a); });
      box.innerHTML = vidapiBtn + list.map(function (s, i) {
        var q = Addons.streamQuality(s), http = /^http:/i.test(s.url);
        return '<button class="src f" data-k="src-' + i + '" data-i="' + i + '"><b>' + esc(s.addon || '') + (q && q < 10000 ? ' · <em>' + q + 'p</em>' : '') +
          (http ? ' <small class="warn">' + esc(t('httpWarn')) + '</small>' : '') + '</b><span>' + esc(((s.name || '') + ' ' + (s.title || s.description || '')).trim().slice(0, 160)) + '</span></button>';
      }).join('') + (done && !list.length && !vidapiBtn ? '<div class="src-wait">' + esc(t('noSources')) + '</div>' : (done ? '' : '<div class="src-wait small"><div class="spinner"></div></div>'));
      $$('.src[data-i]', box).forEach(function (b) { b.onclick = function () { var s = list[+b.getAttribute('data-i')]; closeModal(); Player.playDirect(s, ctx, onPlayerClose); }; });
      $$('.src[data-emb]', box).forEach(function (b) { b.onclick = function () { var p = Addons.embedById(b.getAttribute('data-emb')); Store.setTv('lastEmbed', p.id); closeModal(); Player.playEmbed(p, ctx, onPlayerClose); }; });
      var k = had && $('[data-k="' + had + '"]', box); Nav.focus(k || $('.f', box));
    };
    Addons.getStreams(m.type, id, Store.get().addons, function (l) { draw(l, false); }).then(function (l) {
      draw(l, true);
      // same source as last time (resume): preselect it
      if (lastSrc && lastSrc.source && lastSrc.source.url) {
        var i = l.map(function (s) { return s.url; }).indexOf(lastSrc.source.url);
        if (i >= 0) Nav.focus($('[data-k="src-' + i + '"]'));
      }
    });
    if (!vidapiBtn) return;
    draw([], false);
  }

  // ---------- search ----------
  function screenSearch(p) {
    shell('search', '<div class="scroll search-page"><div class="search-box"><span class="s-ic">' + ICONS.search + '</span>' +
      '<input class="f" id="q" type="text" data-k="q" placeholder="' + esc(t('searchPh')) + '" value="' + esc(p.q || '') + '" autocomplete="off"></div>' +
      '<div id="sRes" class="grid"></div><p class="hint" id="sHint">' + esc(t('searchHint')) + '</p></div>');
    var inp = $('#q'), timer = null, seq = 0;
    var run = function () {
      var q = inp.value.trim(); p.q = q;
      if (q.length < 2) { $('#sRes').innerHTML = ''; $('#sHint').style.display = ''; return; }
      var my = ++seq; $('#sHint').style.display = 'none'; $('#sRes').innerHTML = '<div class="center-load"><div class="spinner"></div></div>';
      Addons.search(Store.get().addons, q).then(function (res) {
        if (my !== seq || !$('#sRes')) return;
        res = res.filter(function (m) { return Addons.allowedFor(Store.profile(), m); }).slice(0, 48);
        $('#sRes').innerHTML = res.length ? res.map(function (m, i) { return posterCard(m, 's-' + i); }).join('') : '<p class="hint">' + esc(t('noResults')) + '</p>';
        bindCards($('#sRes'));
      });
    };
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 600); });
    inp.addEventListener('keydown', function (e) { if (e.keyCode === 13) { clearTimeout(timer); run(); inp.blur(); var c = $('#sRes .f'); if (c) Nav.focus(c); } });
    if (p.q) run();
    if (!p.focus) p.focus = '#q';
  }

  // ---------- my list ----------
  function screenList() {
    var list = Store.pdata().list || [];
    shell('list', '<div class="scroll list-page"><h1 class="page-h">' + esc(t('myList')) + '</h1>' +
      (list.length ? '<div class="grid">' + list.map(function (m, i) { return posterCard(m, 'l-' + i); }).join('') + '</div>' : '<p class="hint">' + esc(t('listEmpty')) + '</p>') + '</div>');
    bindCards(app);
  }

  // ---------- add-ons ----------
  function screenAddons() {
    var s = Store.get();
    shell('addons', '<div class="scroll addons-page"><h1 class="page-h">' + esc(t('addonsTitle')) + '</h1>' +
      '<div class="install"><input class="f" id="aUrl" type="url" data-k="aurl" placeholder="' + esc(t('installUrlPh')) + '" autocomplete="off"><button class="btn primary f" id="aGo" data-k="ago">' + esc(t('install')) + '</button></div>' +
      '<div class="addon-list">' + s.addons.map(function (a, i) {
        var m = a.manifest || {}, torrentOnly = false;
        return '<div class="addon' + (a.disabled ? ' off' : '') + '"><div class="a-txt"><b>' + esc(m.name || a.id) + (a.core ? ' <small>' + esc(t('core')) + '</small>' : '') +
          (/^http:/i.test(a.transportUrl) ? ' <small class="warn">' + esc(t('httpWarn')) + '</small>' : '') + '</b><span>' + esc((m.description || '').slice(0, 140)) + '</span></div>' +
          (a.core ? '' : '<button class="btn glass f" data-k="at-' + i + '" data-tog="' + i + '">' + esc(a.disabled ? t('disabled') : t('enabled')) + '</button>' +
          '<button class="btn glass f" data-k="ar-' + i + '" data-rm="' + i + '">' + esc(t('remove')) + '</button>') + '</div>';
      }).join('') + '</div><p class="hint">' + esc(t('addonDisclaimer')) + '</p></div>');
    $('#aGo').onclick = function () {
      var u = $('#aUrl').value.trim(); if (!u) return;
      toast(t('installing'));
      Addons.installAddon(u).then(function (a) { Store.addAddon(a); homeCache.rows = {}; toast(t('installedOk')); render(); }, function () { toast(t('installFail')); });
    };
    $$('[data-tog]').forEach(function (b) { b.onclick = function () { Store.toggleAddon(s.addons[+b.getAttribute('data-tog')].transportUrl); homeCache = { hero: null, rows: {} }; var k = b.getAttribute('data-k'); render(); Nav.focus($('[data-k="' + k + '"]')); }; });
    $$('[data-rm]').forEach(function (b) { b.onclick = function () { Store.removeAddon(s.addons[+b.getAttribute('data-rm')].transportUrl); homeCache = { hero: null, rows: {} }; render(); }; });
  }

  // ---------- settings ----------
  function screenSettings() {
    var s = Store.get().settings, tv = Store.tv(), u = Cloud.user();
    var langName = function (c) { var x = CONTENT_LANGS.filter(function (y) { return y[0] === c; })[0]; return x ? x[1] : c; };
    var item = function (k, label, val) { return '<button class="set f" data-k="set-' + k + '" data-set="' + k + '"><span>' + esc(label) + '</span><b>' + esc(val) + '</b></button>'; };
    var ss = Store.syncState();
    shell('settings', '<div class="scroll settings-page"><h1 class="page-h">' + esc(t('settings')) + '</h1>' +
      '<h3>' + esc(t('secAccount')) + '</h3><div class="set-box"><p class="set-note">' + esc(u ? t('signedInAs', { e: u.email }) + ' · ' + (ss === 'ok' ? t('syncOk') : ss === 'syncing' ? t('syncing') : ss === 'error' ? t('syncErr') : '') : t('notSignedIn')) + '</p>' +
        (u ? '<div class="btns"><button class="btn glass f" id="sSync" data-k="ssync">' + esc(t('syncNow')) + '</button><button class="btn glass f" id="sOut" data-k="sout">' + esc(t('signOut')) + '</button></div>'
           : '<button class="btn primary f" id="sIn" data-k="sin">' + esc(t('signIn')) + '</button>') +
        '<button class="btn glass f" id="sProf" data-k="sprof">' + esc(t('switchProfile')) + '</button></div>' +
      '<h3>' + esc(t('secPlayback')) + '</h3><div class="set-box">' +
        item('vidapiOn', t('vidapiOpt'), tv.vidapiOn ? t('on') : t('off')) +
        item('subLang', t('subLang'), langName(s.subLang)) + item('subFallback', t('subFallback'), langName(s.subFallback)) +
        item('autoSubs', t('autoSubs'), s.autoSubs ? t('on') : t('off')) + item('autoNext', t('autoNext'), s.autoNext ? t('on') : t('off')) +
        item('resume', t('resumeOpt'), s.resume !== false ? t('on') : t('off')) + '</div>' +
      '<h3>' + esc(t('secLanguage')) + '</h3><div class="set-box">' + item('lang', t('appLang'), s.lang === 'en' ? 'English' : 'العربية') + '</div>' +
      '<h3>' + esc(t('secAbout')) + '</h3><div class="set-box"><p class="set-note">' + esc(t('aboutText')) + ' · ' + esc(t('version')) + ' ' + APP_VERSION + '</p></div><div class="pad"></div></div>');
    var sIn = $('#sIn'); if (sIn) sIn.onclick = function () { signInModal(function () { render(); }); };
    var sOut = $('#sOut'); if (sOut) sOut.onclick = function () { Store.signOut(); render(); };
    var sSync = $('#sSync'); if (sSync) sSync.onclick = function () { Store.pullNow().then(function () { return Store.pushNow(); }).then(function () { render(true); }); };
    $('#sProf').onclick = function () { stack = [{ name: 'profiles', params: {} }]; render(); };
    var reopen = function (k) { render(); Nav.focus($('[data-k="set-' + k + '"]')); };
    $$('.set').forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-set');
        if (k === 'autoSubs' || k === 'autoNext') { Store.setSetting(k, !s[k]); return reopen(k); }
        if (k === 'resume') { Store.setSetting(k, s.resume === false); return reopen(k); }
        if (k === 'vidapiOn') { Store.setTv('vidapiOn', !tv.vidapiOn); return reopen(k); }
        if (k === 'lang') return modalList(t('appLang'), [['ar', 'العربية'], ['en', 'English']].map(function (x) { return { label: x[1], on: s.lang === x[0], run: function () { Store.setSetting('lang', x[0]); reopen(k); } }; }));
        modalList(t(k), CONTENT_LANGS.map(function (x) { return { label: x[1], on: s[k] === x[0], run: function () { Store.setSetting(k, x[0]); reopen(k); } }; }));
      };
    });
  }

  // ---------- modals ----------
  var modalPrevFocus = null, modalPrevHandler = null;
  function openModal(html) {
    closeModal(true);
    modalPrevFocus = Nav.current(); modalPrevHandler = Nav.handler; Nav.handler = null;
    var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html;
    document.body.appendChild(m);
    Nav.first();
    return m;
  }
  function closeModal(silent) {
    var m = $('.modal'); if (!m) return;
    m.parentNode.removeChild(m);
    if (silent === true) return;
    Nav.handler = modalPrevHandler;
    if (modalPrevFocus && document.body.contains(modalPrevFocus)) Nav.focus(modalPrevFocus); else Nav.first();
  }
  function modalList(title, items) {
    openModal('<div class="sheet"><h2>' + esc(title) + '</h2><div class="opt-list scroll">' + items.map(function (x, i) {
      return '<button class="opt f' + (x.on ? ' sel' : '') + '" data-o="' + i + '">' + (x.on ? ICONS.check : '<i></i>') + '<span>' + esc(x.label) + '</span></button>';
    }).join('') + '</div></div>');
    $$('.opt').forEach(function (b) { b.onclick = function () { var x = items[+b.getAttribute('data-o')]; closeModal(); x.run(); }; });
    var sel = $('.opt.sel'); if (sel) Nav.focus(sel);
  }
  function pinModal(p, ok) {
    var code = '';
    openModal('<div class="sheet pin"><h2>' + esc(t('enterPin')) + '</h2><div class="pin-dots" dir="ltr"><i></i><i></i><i></i><i></i></div><div class="pin-pad" dir="ltr">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(function (d) { return d === '' ? '<span></span>' : '<button class="key f" data-d="' + d + '">' + d + '</button>'; }).join('') + '</div><p class="pin-err" id="pinErr"></p></div>');
    var dots = function () { $$('.pin-dots i').forEach(function (el, i) { el.className = i < code.length ? 'on' : ''; }); };
    var press = function (d) {
      if (d === '⌫') code = code.slice(0, -1); else if (code.length < 4) code += d;
      dots();
      if (code.length === 4) {
        if (pinMatches(p.pin, code)) { closeModal(); ok(); }
        else { $('#pinErr').textContent = t('wrongPin'); code = ''; setTimeout(dots, 300); }
      }
    };
    $$('.key').forEach(function (b) { b.onclick = function () { press(b.getAttribute('data-d')); }; });
    Nav.handler = function (e) { var k = e.keyCode; if (k >= 48 && k <= 57) { press(String(k - 48)); return true; } return false; };
  }
  function signInModal(done) {
    openModal('<div class="sheet signin"><div class="si-logo">' + LOGO + '</div><h2>' + esc(t('signIn')) + '</h2><p class="set-note">' + esc(t('notSignedIn')) + '</p>' +
      '<input class="f" id="siE" type="email" placeholder="' + esc(t('email')) + '" autocomplete="off">' +
      '<input class="f" id="siP" type="password" placeholder="' + esc(t('password')) + '" autocomplete="off">' +
      '<p class="pin-err" id="siErr"></p><button class="btn primary f" id="siGo">' + esc(t('signIn')) + '</button></div>');
    $('#siGo').onclick = function () {
      $('#siErr').textContent = t('loading');
      Store.signIn($('#siE').value, $('#siP').value).then(function () { closeModal(); done(); }, function (e) { $('#siErr').textContent = t(Cloud.errKey(e)); });
    };
  }
  function confirmExit() {
    openModal('<div class="sheet small"><div class="si-logo">' + LOGO + '</div><h2>' + esc(t('exitQ')) + '</h2><div class="btns center"><button class="btn primary f" id="exGo">' + esc(t('exit')) + '</button><button class="btn glass f" id="exNo">' + esc(t('cancel')) + '</button></div></div>');
    $('#exGo').onclick = function () { Store.pushNow(); try { if (window.webOS && webOS.platformBack) webOS.platformBack(); else window.close(); } catch (e) { window.close(); } };
    $('#exNo').onclick = function () { closeModal(); };
    Nav.focus($('#exNo'));
  }

  var SCREENS = { profiles: screenProfiles, home: screenHome, title: screenTitle, search: screenSearch, list: screenList, addons: screenAddons, settings: screenSettings };
  window.App = { go: go, modalList: modalList, render: render };

  // ---------- start: short splash, then "who's watching" ----------
  bootStep('5 app.js');
  app.innerHTML = '<div class="splash">' + LOGO + '<div class="word">' + esc(t('appName')) + '</div></div>';
  var start = (location.hash.match(/screen=(\w+)/) || [])[1]; // used only by the headless screenshot script
  setTimeout(function () { try {
    if (start && start !== 'profiles') { Store.selectProfile(Store.get().profiles[0].id); stack = [{ name: start, params: {} }]; }
    else stack = [{ name: 'profiles', params: {} }];
    render(); bootStep('6 render ok');
  } catch (e) { bootFail('render', e); } }, start ? 0 : 1600);
})();
