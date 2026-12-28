// Stremio add-on protocol client (manifest / catalog / meta / stream / subtitles) — TV port of the phone app's
// src/addons.js. TV plays only direct http(s) streams; torrent (infoHash/magnet) and externalUrl links are dropped.
(function () {
  var CINEMETA = 'https://v3-cinemeta.strem.io/manifest.json';
  var WATCHHUB = 'https://watchhub.strem.io/manifest.json';
  var OPENSUBS = 'https://opensubtitles-v3.strem.io/manifest.json';
  var OPEN_MOVIES_URL = 'builtin://open-movies';
  var OPEN_MOVIES = [
    { id: 'tt1254207', name: 'Big Buck Bunny', year: '2008', urls: [
      ['MP4 720p · archive.org', 'https://archive.org/download/BigBuckBunny_124/Content/big_buck_bunny_720p_surround.mp4'],
      ['HLS · mux', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8']] },
    { id: 'tt1727587', name: 'Sintel', year: '2010', urls: [
      ['MP4 · archive.org', 'https://archive.org/download/Sintel/sintel-2048-stereo.mp4'],
      ['MP4 SD · archive.org', 'https://archive.org/download/Sintel/sintel-2048-stereo_512kb.mp4']] },
    { id: 'tt2285752', name: 'Tears of Steel', year: '2012', urls: [
      ['HLS · Unified Streaming', 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8']] },
    { id: 'tt0807840', name: 'Elephants Dream', year: '2006', urls: [
      ['MP4 HD · archive.org', 'https://archive.org/download/ElephantsDream/ed_hd.mp4'],
      ['MP4 SD · archive.org', 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4']] }
  ];
  var DEFAULT_ADDONS = [
    { transportUrl: CINEMETA, core: true, id: 'com.linvo.cinemeta', manifest: {
      id: 'com.linvo.cinemeta', name: 'Cinemeta', version: '3', description: 'Official movie & series metadata',
      resources: ['catalog', 'meta'], types: ['movie', 'series'], idPrefixes: ['tt'],
      catalogs: [
        { type: 'movie', id: 'top', name: 'Popular', extra: [{ name: 'search' }, { name: 'genre' }, { name: 'skip' }] },
        { type: 'series', id: 'top', name: 'Popular', extra: [{ name: 'search' }, { name: 'genre' }, { name: 'skip' }] },
        { type: 'movie', id: 'imdbRating', name: 'Featured', extra: [{ name: 'genre' }, { name: 'skip' }] },
        { type: 'series', id: 'imdbRating', name: 'Featured', extra: [{ name: 'genre' }, { name: 'skip' }] }] } },
    { transportUrl: OPEN_MOVIES_URL, core: true, id: 'builtin.openmovies', manifest: {
      id: 'builtin.openmovies', name: 'Open Movies (Blender, CC BY)', version: '1',
      description: 'Free Creative Commons films by the Blender Foundation, streamed directly.',
      resources: ['catalog', 'stream'], types: ['movie'], idPrefixes: ['tt'], catalogs: [{ type: 'movie', id: 'open', name: 'Open Movies' }] } },
    { transportUrl: WATCHHUB, id: 'org.stremio.watchhub', manifest: { id: 'org.stremio.watchhub', name: 'WatchHub', version: '1',
      description: 'Where to watch on official services', resources: ['stream'], types: ['movie', 'series'], idPrefixes: ['tt'], catalogs: [] } },
    { transportUrl: OPENSUBS, id: 'org.stremio.opensubtitlesv3', manifest: { id: 'org.stremio.opensubtitlesv3', name: 'OpenSubtitles v3', version: '1',
      description: 'Subtitles', resources: ['subtitles'], types: ['movie', 'series'], idPrefixes: ['tt'], catalogs: [] } }
  ];

  function normalizeUrl(u) {
    var s = String(u || '').trim();
    if (s.indexOf('stremio://') === 0) s = 'https://' + s.slice(10);
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    if (!/manifest\.json(\?.*)?$/.test(s)) s = s.replace(/\/+$/, '') + '/manifest.json';
    return s;
  }
  var base = function (u) { return u.replace(/\/manifest\.json(\?.*)?$/, ''); };

  function getJSON(url, ms) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest(), done = false;
      var timer = setTimeout(function () { if (!done) { done = true; try { xhr.abort(); } catch (e) {} reject(new Error('timeout')); } }, ms || 12000);
      xhr.open('GET', url, true);
      xhr.onload = function () {
        if (done) return; done = true; clearTimeout(timer);
        if (xhr.status < 200 || xhr.status >= 300) return reject(new Error('HTTP ' + xhr.status));
        try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); }
      };
      xhr.onerror = function () { if (done) return; done = true; clearTimeout(timer); reject(new Error('network')); };
      xhr.send();
    });
  }
  function getText(url, ms) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url, true); xhr.timeout = ms || 15000;
      xhr.onload = function () { xhr.status >= 200 && xhr.status < 300 ? resolve(xhr.responseText) : reject(new Error('HTTP ' + xhr.status)); };
      xhr.onerror = xhr.ontimeout = function () { reject(new Error('network')); };
      xhr.send();
    });
  }

  var cache = {}, cacheKeys = [];
  function cached(url, ms) {
    var hit = cache[url];
    if (hit && Date.now() - hit.t < 10 * 60 * 1000) return Promise.resolve(hit.v);
    return getJSON(url, ms).then(function (v) {
      cache[url] = { t: Date.now(), v: v }; cacheKeys.push(url);
      if (cacheKeys.length > 300) delete cache[cacheKeys.shift()];
      return v;
    });
  }

  function installAddon(url) {
    var transportUrl = normalizeUrl(url);
    return getJSON(transportUrl).then(function (m) {
      if (!m || !m.id || !m.resources) throw new Error('bad manifest');
      return { transportUrl: transportUrl, id: m.id, manifest: m };
    });
  }
  var resName = function (r) { return typeof r === 'string' ? r : (r && r.name); };
  function supports(addon, resource, type, id) {
    var m = addon.manifest || {};
    var r = (m.resources || []).filter(function (x) { return resName(x) === resource; })[0];
    if (!r) return false;
    var types = (typeof r === 'object' && r.types) || m.types || [];
    if (type && types.length && types.indexOf(type) < 0) return false;
    var prefixes = (typeof r === 'object' && r.idPrefixes) || m.idPrefixes;
    if (id && prefixes && prefixes.length && !prefixes.some(function (p) { return id.indexOf(p) === 0; })) return false;
    return true;
  }
  var active = function (addons) { return addons.filter(function (a) { return !a.disabled && a.manifest; }); };

  function catalogsOf(addons) {
    var out = [];
    active(addons).forEach(function (a) {
      (a.manifest.catalogs || []).forEach(function (c) {
        if ((c.extra || []).some(function (e) { return e.isRequired; })) return;
        out.push({ addon: a, type: c.type, id: c.id, name: c.name });
      });
    });
    return out;
  }
  function openMoviesMetas(addons) {
    return Promise.all(OPEN_MOVIES.map(function (o) {
      return getMeta('movie', o.id, DEFAULT_ADDONS).then(function (m) { m.id = o.id; m.type = 'movie'; return m; },
        function () { return { id: o.id, type: 'movie', name: o.name, releaseInfo: o.year }; });
    }));
  }
  function fetchCatalog(addon, type, id, extra) {
    if (addon.transportUrl === OPEN_MOVIES_URL) return openMoviesMetas();
    var ex = Object.keys(extra || {}).filter(function (k) { return extra[k] !== undefined && extra[k] !== ''; })
      .map(function (k) { return k + '=' + encodeURIComponent(extra[k]); }).join('&');
    var url = base(addon.transportUrl) + '/catalog/' + type + '/' + encodeURIComponent(id) + (ex ? '/' + ex : '') + '.json';
    return cached(url).then(function (j) { return (j.metas || []).map(function (m) { if (!m.type) m.type = type; return m; }); });
  }
  function search(addons, q) {
    var cats = [];
    active(addons).forEach(function (a) {
      (a.manifest.catalogs || []).forEach(function (c) {
        if ((c.extra || []).some(function (e) { return e.name === 'search'; }) || (c.extraSupported || []).indexOf('search') >= 0) cats.push({ a: a, c: c });
      });
    });
    return Promise.all(cats.map(function (x) { return fetchCatalog(x.a, x.c.type, x.c.id, { search: q }).catch(function () { return []; }); }))
      .then(function (lists) {
        var seen = {}, out = [];
        lists.forEach(function (l) { l.forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; out.push(m); } }); });
        return out;
      });
  }
  function getMeta(type, id, addons) {
    var list = active(addons).filter(function (a) { return supports(a, 'meta', type, id); });
    var i = 0;
    function next() {
      if (i >= list.length) return Promise.reject(new Error('no meta'));
      var a = list[i++];
      return cached(base(a.transportUrl) + '/meta/' + type + '/' + encodeURIComponent(id) + '.json')
        .then(function (j) { if (j && j.meta) { if (!j.meta.type) j.meta.type = type; return j.meta; } return next(); }, next);
    }
    return next();
  }

  var streamCache = {};
  // onUpdate(list) fires as each add-on answers; resolves with all direct streams when every add-on is done.
  function getStreams(type, id, addons, onUpdate) {
    var key = type + ':' + id + ':' + active(addons).map(function (a) { return a.transportUrl; }).join('|');
    var hit = streamCache[key];
    if (hit && Date.now() - hit.t < 45 * 60 * 1000) { if (onUpdate) onUpdate(hit.v); return Promise.resolve(hit.v); }
    var direct = [];
    var jobs = active(addons).filter(function (a) { return supports(a, 'stream', type, id); }).map(function (a) {
      if (a.transportUrl === OPEN_MOVIES_URL) {
        var o = OPEN_MOVIES.filter(function (x) { return x.id === id; })[0];
        if (o) {
          var all = o.urls.map(function (u) { return u[1]; });
          o.urls.forEach(function (u, i) {
            direct.push({ addon: 'Open Movies', name: 'Blender · CC BY', title: o.name + ' · ' + u[0], url: u[1],
              fallbacks: all.filter(function (x) { return x !== u[1]; }), builtinRank: 100 - i });
          });
          if (onUpdate) onUpdate(direct.slice());
        }
        return Promise.resolve();
      }
      return getJSON(base(a.transportUrl) + '/stream/' + type + '/' + encodeURIComponent(id) + '.json', 8000).then(function (j) {
        ((j && j.streams) || []).forEach(function (s) {
          if (s.infoHash || /^magnet:/i.test(s.url || '')) return; // torrents: not available on webOS
          if (s.url && /^https?:/i.test(s.url)) { s.addon = a.manifest.name; direct.push(s); }
        });
        if (onUpdate) onUpdate(direct.slice());
      }).catch(function () {});
    });
    return Promise.all(jobs).then(function () {
      direct.sort(function (x, y) { return streamQuality(y) - streamQuality(x); });
      if (direct.length) streamCache[key] = { t: Date.now(), v: direct };
      return direct;
    });
  }
  function getSubtitles(type, id, addons, langs) {
    var out = [];
    return Promise.all(active(addons).filter(function (a) { return supports(a, 'subtitles', type, id); }).map(function (a) {
      return getJSON(base(a.transportUrl) + '/subtitles/' + type + '/' + encodeURIComponent(id) + '.json').then(function (j) {
        (j.subtitles || []).forEach(function (s) { if (safeUrl(s.url)) { s.addon = a.manifest.name; out.push(s); } });
      }).catch(function () {});
    })).then(function () {
      var rank = function (l) { for (var i = 0; i < langs.length; i++) if (langs[i] && (l === langs[i][0] || l === langs[i][1])) return i; return 99; };
      return out.sort(function (x, y) { return rank(x.lang) - rank(y.lang); });
    });
  }
  function streamQuality(s) {
    if (s.builtinRank) return 10000 + s.builtinRank;
    var txt = (s.name || '') + ' ' + (s.title || '') + ' ' + (s.description || '');
    var m = txt.match(/(2160|1440|1080|720|576|480|360)p/i);
    if (m) return +m[1];
    return /4k/i.test(txt) ? 2160 : 0;
  }
  var KID_OK = ['Animation', 'Family'], KID_BAD = ['Horror', 'Crime', 'War', 'Thriller', 'Mystery'];
  function allowedFor(profile, meta) {
    if (!profile || (profile.maturity === 'adult' && !profile.kids)) return true;
    var g = meta.genres || meta.genre || [];
    var has = function (l) { return g.some(function (x) { return l.indexOf(x) >= 0; }); };
    if (profile.kids || profile.maturity === 'all') return has(KID_OK) && !has(KID_BAD);
    if (profile.maturity === 'teen') return g.indexOf('Horror') < 0;
    return true;
  }
  // VidAPI embed URL (documented vaplayer.ru endpoints), same as the phone's src/vidapi.js.
  function vidApiUrl(o) {
    var id = String(o.id || '').trim();
    if (!/^(tt\d+|\d+)$/.test(id)) return null;
    var path;
    if (o.type === 'series') {
      var sn = Number(o.season), ep = Number(o.episode);
      if (!(sn >= 0 && sn % 1 === 0) || !(ep >= 1 && ep % 1 === 0)) return null;
      path = '/embed/tv/' + encodeURIComponent(id) + '/' + sn + '/' + ep;
    } else path = '/embed/movie/' + encodeURIComponent(id);
    var q = ['autoplay=1'];
    if (o.lang && o.lang !== 'off' && /^[a-z]{2,3}$/i.test(o.lang)) q.push('ds_lang=' + encodeURIComponent(o.lang));
    if (o.startAt > 0) q.push('resumeAt=' + Math.floor(o.startAt));
    q.push('primaryColor=' + encodeURIComponent('#e50914'));
    return 'https://vaplayer.ru' + path + '?' + q.join('&');
  }

  // Embedded web players, same providers and URL shapes as the phone's src/embeds.js. Each is a documented,
  // keyless iframe player opened as-is: no extraction, no captcha/protection bypass.
  function qs(pairs) { return pairs.filter(function (x) { return x[1] !== undefined && x[1] !== null && x[1] !== ''; }).map(function (x) { return encodeURIComponent(x[0]) + '=' + encodeURIComponent(x[1]); }).join('&'); }
  function isTv(type) { return type === 'series' || type === 'tv'; }
  function okId(id) { return /^(tt\d+|\d+)$/.test(String(id || '')); }
  function epOk(s, e) { s = Number(s); e = Number(e); return s >= 1 && s % 1 === 0 && e >= 1 && e % 1 === 0; }
  function secs(x) { x = Number(x); return x > 0 ? String(Math.floor(x)) : null; }
  var EMBEDS = [
    { id: 'vidora', name: 'Vidora', host: /^https:\/\/([a-z0-9-]+\.)*vidora\.ac$/i,
      build: function (o) {
        if (!/^\d+$/.test(String(o.tmdb || ''))) return null; // TMDB ids only
        var path = isTv(o.type) ? (epOk(o.season, o.episode) ? '/tv/' + o.tmdb + '/' + Number(o.season) + '/' + Number(o.episode) : null) : '/movie/' + o.tmdb;
        return path ? 'https://vidora.ac' + path + '?' + qs([['autoplay', 'true'], ['primaryColor', 'e52b24'], ['startAt', secs(o.startAt)]]) : null;
      } },
    { id: 'bingeapi', name: 'BingeAPI', host: /^https:\/\/([a-z0-9-]+\.)*bingeapi\.st$/i, seekCmd: true,
      build: function (o) {
        var id = okId(o.tmdb) ? o.tmdb : o.imdb; if (!okId(id)) return null;
        var path = isTv(o.type) ? (epOk(o.season, o.episode) ? '/embed/tv/' + id + '/' + Number(o.season) + '/' + Number(o.episode) : null) : '/embed/movie/' + id;
        if (!path) return null;
        var sl = o.lang === 'ar' ? 'ara' : o.lang === 'en' ? 'eng' : null;
        return 'https://bingeapi.st' + path + '?' + qs([['color', 'e52b24'], ['autoplay', '1'], ['sub_lang', sl], ['sub_os', sl ? '1' : null], ['resume', '0']]);
      } },
    { id: 'viduki', name: 'Viduki', host: /^https:\/\/(www\.)?viduki\.net$/i,
      build: function (o) {
        var id = okId(o.tmdb) ? o.tmdb : o.imdb; if (!okId(id)) return null;
        var path = isTv(o.type) ? (epOk(o.season, o.episode) ? '/1/tv/' + id + '/' + Number(o.season) + '/' + Number(o.episode) : null) : '/1/movie/' + id;
        return path ? 'https://www.viduki.net' + path + '?' + qs([['color', 'e52b24']]) : null;
      } },
    { id: 'vidapi', name: 'VidAPI', host: /^https:\/\/([a-z0-9-]+\.)*vaplayer\.ru$/i, optIn: true,
      build: function (o) { return vidApiUrl({ type: o.type, id: o.imdb || o.tmdb, season: o.season, episode: o.episode, lang: o.lang, startAt: o.startAt }); } }
  ];
  function embedById(id) { for (var i = 0; i < EMBEDS.length; i++) if (EMBEDS[i].id === id) return EMBEDS[i]; return null; }

  window.Addons = { EMBEDS: EMBEDS, embedById: embedById, DEFAULT_ADDONS: DEFAULT_ADDONS, OPEN_MOVIES_URL: OPEN_MOVIES_URL, normalizeUrl: normalizeUrl, installAddon: installAddon,
    catalogsOf: catalogsOf, fetchCatalog: fetchCatalog, search: search, getMeta: getMeta, getStreams: getStreams, getSubtitles: getSubtitles,
    getText: getText, getJSON: getJSON, streamQuality: streamQuality, allowedFor: allowedFor, vidApiUrl: vidApiUrl, supports: supports };
})();
