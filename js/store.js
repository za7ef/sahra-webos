// App state (same shape as the phone app's store): profiles, per-profile list/progress/watched, settings, add-ons.
// Saved in localStorage; merged with the cloud copy when signed in. TV-only preferences live in a separate key and
// are never synced.
(function () {
  bootStep('3 store.js');
  var A = Sync.assign;
  var KEY = 'sahra-tv:v1', TVKEY = 'sahra-tv:prefs';
  var MAX_PROGRESS = 150, MAX_WATCHED = 1500;
  var DEFAULT_SETTINGS = { lang: 'ar', theme: 'orbit', audioLang: 'ar', subLang: 'ar', subFallback: 'en', autoSubs: true, autoNext: true, resume: true, skip: 10 };
  var TV_DEFAULTS = { vidapiOn: false, lastEmbed: '' }; // VidAPI is opt-in, as on the phone
  function newest(m, max) {
    var keys = Object.keys(m); if (keys.length <= max) return m;
    var o = {}; keys.sort(function (a, b) { return (m[b].at || 0) - (m[a].at || 0); }).slice(0, max).forEach(function (k) { o[k] = m[k]; });
    return o;
  }
  function newProfile(name, i) {
    return { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name,
      icon: ['planet', 'rocket', 'moon', 'flash'][i % 4], color: ['#8B5CF6', '#22D3EE', '#10B981', '#F5B83D'][i % 4],
      kids: false, maturity: 'adult', pin: null, at: Date.now() };
  }
  var s, tv, listeners = [];
  (function load() {
    var p = newProfile('محمد', 0);
    s = { settings: DEFAULT_SETTINGS, addons: Addons.DEFAULT_ADDONS, profiles: [p], activeProfile: null, data: {} };
    s.data[p.id] = { list: [], progress: {} };
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw) {
        s = A(s, raw, { settings: A(DEFAULT_SETTINGS, raw.settings), activeProfile: null });
        Addons.DEFAULT_ADDONS.forEach(function (a) {
          if (a.core && !s.addons.some(function (x) { return x.id === a.id; })) s.addons.unshift(a);
        });
      }
    } catch (e) {}
    try { tv = A(TV_DEFAULTS, JSON.parse(localStorage.getItem(TVKEY) || '{}')); } catch (e) { tv = A(TV_DEFAULTS); }
    I18N.set(s.settings.lang);
  })();

  var saveT = null, pushT = null, lastPushAt = 0, pulledOnce = false, syncState = 'idle';
  function persist() {
    clearTimeout(saveT);
    saveT = setTimeout(function () { var o = A(s); delete o.activeProfile; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }, 600);
  }
  function changed(cloudToo) {
    persist();
    if (cloudToo !== false) schedulePush();
    listeners.forEach(function (f) { f(); });
  }
  function upd(fn, cloudToo) { s = fn(s); changed(cloudToo); }
  function updData(fn) {
    upd(function (p) { var d = p.data[p.activeProfile] || { list: [], progress: {} }; var data = A(p.data); data[p.activeProfile] = fn(d); return A(p, { data: data }); });
  }

  // ---- cloud ----
  function setSync(x) { syncState = x; listeners.forEach(function (f) { f(); }); }
  function applyCloud(cloud) {
    var merged = Sync.mergeState(s, cloud);
    if (!Sync.sameCloud(Sync.toCloud(merged), Sync.toCloud(s))) {
      if (merged.settings.lang !== s.settings.lang) I18N.set(merged.settings.lang);
      s = merged; persist(); listeners.forEach(function (f) { f(); });
    }
    var have = {}; s.addons.forEach(function (a) { have[a.transportUrl] = 1; });
    ((cloud && cloud.addons) || []).forEach(function (a) {
      if (have[a.transportUrl] || !/^https?:/i.test(a.transportUrl)) return;
      Addons.installAddon(a.transportUrl).then(function (x) {
        if (s.addons.some(function (y) { return y.transportUrl === x.transportUrl; })) return;
        x.disabled = a.disabled; s = A(s, { addons: s.addons.concat([x]) }); changed(false);
      }).catch(function () {});
    });
  }
  function pullNow() {
    if (!Cloud.user()) return Promise.resolve();
    setSync('syncing');
    return Cloud.pull().then(function (cloud) {
      if (cloud) applyCloud(cloud);
      pulledOnce = true; setSync('ok');
      if (!cloud) return pushNow();
    }, function () { setSync('error'); });
  }
  function pushNow() {
    // Never write to the shared document before we have merged it once: the phone's data must not be overwritten.
    if (!Cloud.user() || !pulledOnce) return Promise.resolve();
    clearTimeout(pushT); pushT = null; lastPushAt = Date.now();
    return Cloud.push(Sync.toCloud(s)).then(function () { setSync('ok'); }, function () { setSync('error'); });
  }
  function schedulePush() {
    if (!Cloud.user() || !pulledOnce) return;
    clearTimeout(pushT);
    pushT = setTimeout(pushNow, Math.max(2000, lastPushAt + 30000 - Date.now())); // at most one write per 30 s
  }
  setInterval(function () { if (Cloud.user() && !pushT) pullNow(); }, 90000); // picks up the phone's changes
  document.addEventListener('visibilitychange', function () { if (document.hidden && pushT) pushNow(); else if (!document.hidden) pullNow(); });

  window.Store = {
    get: function () { return s; },
    tv: function () { return tv; },
    setTv: function (k, v) { tv[k] = v; localStorage.setItem(TVKEY, JSON.stringify(tv)); },
    on: function (f) { listeners.push(f); },
    syncState: function () { return syncState; },
    pullNow: pullNow, pushNow: pushNow,
    signIn: function (e, p) { return Cloud.signIn(e, p).then(function () { pulledOnce = false; return pullNow(); }); },
    signOut: function () { if (pushT) pushNow(); Cloud.signOut(); pulledOnce = false; setSync('idle'); },
    profile: function () { var id = s.activeProfile; return s.profiles.filter(function (p) { return p.id === id; })[0] || null; },
    pdata: function () { return (s.activeProfile && s.data[s.activeProfile]) || { list: [], progress: {}, watched: {} }; },
    setSetting: function (k, v) {
      if (k === 'lang') I18N.set(v);
      upd(function (p) { var st = A(p.settings); st[k] = v; return A(p, { settings: st, settingsAt: Date.now() }); });
    },
    selectProfile: function (id) { s = A(s, { activeProfile: id }); listeners.forEach(function (f) { f(); }); },
    inList: function (id) { return Store.pdata().list.some(function (x) { return x.id === id; }); },
    toggleList: function (meta) {
      updData(function (d) {
        var has = d.list.some(function (x) { return x.id === meta.id; }), now = Date.now();
        if (has) { var rm = A(d.removed); rm[meta.id] = now; return A(d, { list: d.list.filter(function (x) { return x.id !== meta.id; }), removed: rm }); }
        return A(d, { list: [{ id: meta.id, type: meta.type, name: meta.name, poster: meta.poster, background: meta.background, at: now }].concat(d.list) });
      });
    },
    saveProgress: function (entry) {
      updData(function (d) {
        var at = Date.now(), pr = A(d.progress), w = A(d.watched);
        pr[entry.metaId] = A(entry, { at: at });
        var we = { pos: entry.pos, dur: entry.dur, at: at }; if (entry.source) we.source = entry.source;
        w[entry.videoId || entry.metaId] = we;
        return A(d, { progress: newest(pr, MAX_PROGRESS), watched: newest(w, MAX_WATCHED) });
      });
    },
    addAddon: function (a) { upd(function (p) { return A(p, { addons: p.addons.filter(function (x) { return x.transportUrl !== a.transportUrl; }).concat([a]) }); }); },
    removeAddon: function (url) { upd(function (p) { return A(p, { addons: p.addons.filter(function (x) { return x.transportUrl !== url || x.core; }) }); }); },
    toggleAddon: function (url) { upd(function (p) { return A(p, { addons: p.addons.map(function (x) { return x.transportUrl === url ? A(x, { disabled: !x.disabled }) : x; }) }); }); }
  };
  if (Cloud.user()) setTimeout(pullNow, 300);
})();
