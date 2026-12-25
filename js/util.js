// Small helpers shared by every screen. Everything that comes from an add-on or the network is escaped
// before it reaches innerHTML (esc) and image/stream URLs must be http(s) (safeUrl).
(function () {
  bootStep('2 util.js');
  // flex gap (Chromium 84+) — webOS 6 (Chromium 79) lacks it; CSS falls back to margins under html.nogap
  (function () { var d = document.createElement('div'); d.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute'; d.appendChild(document.createElement('div')); d.appendChild(document.createElement('div')); document.documentElement.appendChild(d); if (d.scrollHeight !== 1) document.documentElement.className += ' nogap'; d.parentNode.removeChild(d); })();
  window.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"'`]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c];
    });
  };
  window.safeUrl = function (u) { u = String(u || ''); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };
  // TV RAM is small (1.5 GB): ask the metadata image CDN for medium sizes instead of large ones
  window.tvImg = function (u) { return safeUrl(u).replace(/(images\.metahub\.space\/(?:poster|background)\/)large\//, '$1medium/').replace(/image\.tmdb\.org\/t\/p\/original\//, 'image.tmdb.org/t/p/w780/'); };
  window.cssUrl = function (u) { u = safeUrl(u); return u ? "url('" + u.replace(/'/g, '%27').replace(/\)/g, '%29') + "')" : 'none'; };
  window.$ = function (sel, root) { return (root || document).querySelector(sel); };
  window.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  window.fmtTime = function (s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return (h ? h + ':' + p(m) : m) + ':' + p(x);
  };
  var toastT = null;
  window.toast = function (msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.className = 'show';
    clearTimeout(toastT); toastT = setTimeout(function () { el.className = ''; }, 3200);
  };
  // SHA-256 (same as the phone app's src/pin.js) so profile PIN hashes match across devices.
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(str) {
    var bytes = [], u = unescape(encodeURIComponent(str)), i;
    for (i = 0; i < u.length; i++) bytes.push(u.charCodeAt(i));
    var l = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (l >>> (i * 8)) & 0xff);
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var r = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (var o = 0; o < bytes.length; o += 64) {
      var w = new Array(64);
      for (i = 0; i < 16; i++) w[i] = (bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3];
      for (i = 16; i < 64; i++) {
        var s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
      for (i = 0; i < 64; i++) {
        var t1 = (k + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      var add = [a, b, c, d, e, f, g, k];
      h = h.map(function (v, j) { return (v + add[j]) | 0; });
    }
    return h.map(function (v) { return ('00000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
  }
  window.pinMatches = function (stored, code) {
    if (!stored) return false;
    return stored.indexOf('h1:') === 0 ? stored === 'h1:' + sha256('m-app-pin:' + code) : stored === code;
  };
  // SRT / WebVTT → [{s, e, text}]
  window.parseSubs = function (txt) {
    var out = [], blocks = String(txt || '').replace(/\r/g, '').split(/\n\s*\n/);
    var ts = function (x) { var m = x.match(/(?:(\d+):)?(\d+):(\d+)[,.](\d+)/); return m ? (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000 : 0; };
    blocks.forEach(function (b) {
      var lines = b.split('\n'), i = 0;
      while (i < lines.length && lines[i].indexOf('-->') < 0) i++;
      if (i >= lines.length) return;
      var p = lines[i].split('-->');
      var text = lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').trim();
      if (text) out.push({ s: ts(p[0]), e: ts(p[1]), text: text });
    });
    return out;
  };
})();
