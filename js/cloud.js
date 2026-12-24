// Firebase account + sync over the public REST APIs (no SDK, works on older webOS browsers).
// Same project and the same document as the phone app: users/{uid}/app/state, protected by its Firestore rules.
// The API key below is Firebase's public web client key (not a secret); access is enforced by Firestore rules.
(function () {
  var CFG = { apiKey: 'AIzaSyAaVk6SQ53kF9PBWh4fA3j2nQVh6skDEJs', projectId: 'm-app-d22bb' };
  var AUTH_KEY = 'sahra-tv:auth';
  var session = null; // { uid, email, idToken, refreshToken, exp }
  try { session = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch (e) { session = null; }

  function req(method, url, body, headers) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, url, true); x.timeout = 20000;
      x.setRequestHeader('Content-Type', body && typeof body === 'string' && body.indexOf('grant_type') === 0 ? 'application/x-www-form-urlencoded' : 'application/json');
      for (var h in (headers || {})) x.setRequestHeader(h, headers[h]);
      x.onload = function () {
        var j = null; try { j = JSON.parse(x.responseText); } catch (e) {}
        if (x.status >= 200 && x.status < 300) resolve(j || {});
        else { var err = new Error((j && j.error && j.error.message) || ('HTTP ' + x.status)); err.status = x.status; reject(err); }
      };
      x.onerror = x.ontimeout = function () { var e = new Error('NETWORK'); e.code = 'network'; reject(e); };
      x.send(body || null);
    });
  }
  function save() { if (session) localStorage.setItem(AUTH_KEY, JSON.stringify(session)); else localStorage.removeItem(AUTH_KEY); }

  function signIn(email, pass) {
    return req('POST', 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + CFG.apiKey,
      JSON.stringify({ email: String(email).trim(), password: pass, returnSecureToken: true })).then(function (j) {
      session = { uid: j.localId, email: j.email, idToken: j.idToken, refreshToken: j.refreshToken, exp: Date.now() + (+j.expiresIn - 60) * 1000 };
      save(); return session;
    });
  }
  function signOut() { session = null; save(); }
  function token() {
    if (!session) return Promise.reject(new Error('signed out'));
    if (Date.now() < session.exp) return Promise.resolve(session.idToken);
    return req('POST', 'https://securetoken.googleapis.com/v1/token?key=' + CFG.apiKey,
      'grant_type=refresh_token&refresh_token=' + encodeURIComponent(session.refreshToken)).then(function (j) {
      session.idToken = j.id_token; session.refreshToken = j.refresh_token; session.exp = Date.now() + (+j.expires_in - 60) * 1000;
      save(); return session.idToken;
    }, function (e) { if (e.status === 400 || e.status === 401) { signOut(); } throw e; });
  }
  function errKey(e) {
    var m = (e && e.message) || '';
    if (/INVALID_LOGIN|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL|INVALID_CREDENTIAL/.test(m)) return 'errCreds';
    if (/TOO_MANY/.test(m)) return 'errTooMany';
    if (/NETWORK/.test(m)) return 'errNetwork';
    return 'errGeneric';
  }

  // ---- Firestore typed-value conversion ----
  function enc(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return (v % 1 === 0 && Math.abs(v) < 9e15) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'string') return { stringValue: v };
    if (Array.isArray(v)) return { arrayValue: v.length ? { values: v.map(enc) } : {} };
    var f = {}; Object.keys(v).forEach(function (k) { if (v[k] !== undefined) f[k] = enc(v[k]); });
    return { mapValue: { fields: f } };
  }
  function dec(v) {
    if (!v) return null;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return v.booleanValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return v.stringValue;
    if ('timestampValue' in v) return v.timestampValue;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
    if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = dec(f[k]); }); return o; }
    return null;
  }
  var docUrl = function () { return 'https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents/users/' + encodeURIComponent(session.uid) + '/app/state'; };

  function pull() {
    return token().then(function (tk) {
      return req('GET', docUrl(), null, { Authorization: 'Bearer ' + tk }).then(function (d) { return dec({ mapValue: { fields: d.fields || {} } }); },
        function (e) { if (e.status === 404) return null; throw e; });
    });
  }
  function push(payload) {
    return token().then(function (tk) {
      return req('PATCH', docUrl(), JSON.stringify({ fields: enc(payload).mapValue.fields }), { Authorization: 'Bearer ' + tk });
    });
  }
  window.Cloud = { signIn: signIn, signOut: signOut, pull: pull, push: push, errKey: errKey,
    user: function () { return session ? { uid: session.uid, email: session.email } : null; } };
})();
