// Merge rules for local <-> cloud state — a line-for-line port of the phone app's src/sync.js, so the TV and the
// phone merge the same Firestore document the same way.
(function () {
  var assign = function () { var o = {}; for (var i = 0; i < arguments.length; i++) { var s = arguments[i] || {}; for (var k in s) o[k] = s[k]; } return o; };
  var newer = function (a, b) { return ((a && a.at) || 0) >= ((b && b.at) || 0) ? a : b; };
  function mergeMap(a, b) { a = a || {}; b = b || {}; var out = assign(a); Object.keys(b).forEach(function (k) { out[k] = out[k] ? newer(out[k], b[k]) : b[k]; }); return out; }
  function mergeList(la, lb, ra, rb) {
    var removed = assign(ra); rb = rb || {};
    Object.keys(rb).forEach(function (k) { removed[k] = Math.max(removed[k] || 0, rb[k]); });
    var byId = {};
    (la || []).concat(lb || []).forEach(function (x) { byId[x.id] = byId[x.id] ? newer(byId[x.id], x) : x; });
    var list = Object.keys(byId).map(function (k) { return byId[k]; })
      .filter(function (x) { return (x.at || 0) > (removed[x.id] || 0); }).sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
    return { list: list, removed: removed };
  }
  function since(m, t) { var o = {}; Object.keys(m).forEach(function (k) { if ((m[k].at || 0) > t) o[k] = m[k]; }); return o; }
  function dropRemoved(m, rm) {
    var o = {};
    Object.keys(m).forEach(function (k) {
      var r = rm[k] || rm[k.split(':')[0]] || (k.indexOf(':') >= 0 ? rm[k.slice(0, k.lastIndexOf(':', k.lastIndexOf(':') - 1))] : null);
      if (!r || (m[k].at || 0) > r.at) o[k] = m[k];
    });
    return o;
  }
  function mergeData(a, b) {
    a = a || {}; b = b || {};
    var ml = mergeList(a.list, b.list, a.removed, b.removed);
    var clearedAt = Math.max(a.clearedAt || 0, b.clearedAt || 0);
    var histRemoved = mergeMap(a.histRemoved, b.histRemoved);
    return { list: ml.list, removed: ml.removed, clearedAt: clearedAt, histRemoved: histRemoved,
      progress: dropRemoved(since(mergeMap(a.progress, b.progress), clearedAt), histRemoved),
      watched: dropRemoved(since(mergeMap(a.watched, b.watched), clearedAt), histRemoved) };
  }
  var DEVICE_ONLY = ['torrentMode', 'debridProvider', 'debridToken', 'streamServer', 'directUploadKBps', 'geminiKey'];
  function stripLocal(settings) { var o = assign(settings); DEVICE_ONLY.forEach(function (k) { delete o[k]; }); return o; }

  function mergeState(local, cloud) {
    if (!cloud) return local;
    var profiles = {}, deleted = assign(local.deletedProfiles);
    var cd = cloud.deletedProfiles || {};
    Object.keys(cd).forEach(function (k) { deleted[k] = Math.max(deleted[k] || 0, cd[k]); });
    (local.profiles || []).concat(cloud.profiles || []).forEach(function (p) { profiles[p.id] = profiles[p.id] ? newer(profiles[p.id], p) : p; });
    var plist = Object.keys(profiles).map(function (k) { return profiles[k]; }).filter(function (p) { return !deleted[p.id] || (p.at || 0) > deleted[p.id]; });
    var data = {};
    plist.forEach(function (p) { data[p.id] = mergeData(local.data && local.data[p.id], cloud.data && cloud.data[p.id]); });
    var useCloud = (cloud.settingsAt || 0) > (local.settingsAt || 0);
    return assign(local, {
      profiles: plist.length ? plist : local.profiles, data: data, deletedProfiles: deleted,
      settings: useCloud ? assign(local.settings, stripLocal(cloud.settings)) : local.settings,
      settingsAt: Math.max(local.settingsAt || 0, cloud.settingsAt || 0)
    });
  }
  function toCloud(s) {
    return {
      v: 1, profiles: s.profiles, data: s.data, deletedProfiles: s.deletedProfiles || {},
      settings: stripLocal(s.settings), settingsAt: s.settingsAt || 0,
      addons: (s.addons || []).filter(function (a) { return !a.core; }).map(function (a) { return { transportUrl: a.transportUrl, disabled: !!a.disabled }; }),
      updatedAt: Date.now()
    };
  }
  var sameCloud = function (a, b) { return JSON.stringify(assign(a, { updatedAt: 0 })) === JSON.stringify(assign(b, { updatedAt: 0 })); };
  window.Sync = { mergeState: mergeState, toCloud: toCloud, sameCloud: sameCloud, assign: assign };
})();
