// On-screen diagnostics for TVs without a debugger: shows any error large on screen plus a boot-step log.
(function () {
  var steps = [];
  function box() {
    var b = document.getElementById('dbg');
    if (!b) { b = document.createElement('div'); b.id = 'dbg';
      b.style.cssText = 'position:fixed;left:40px;right:40px;bottom:40px;z-index:99999;background:rgba(0,0,0,.9);color:#fff;border:4px solid #E50914;border-radius:16px;padding:24px 32px;font:28px/1.4 monospace;direction:ltr;text-align:left;white-space:pre-wrap;word-break:break-all;max-height:900px;overflow:hidden';
      (document.body || document.documentElement).appendChild(b); }
    return b;
  }
  function show(msg) {
    try { box().textContent = 'Sahra TV error\n' + msg + '\n\nboot: ' + steps.join(' > ') + '\n' + navigator.userAgent; } catch (e) {}
  }
  window.bootStep = function (s) { steps.push(s); };
  window.bootFail = function (where, e) { show(where + ': ' + (e && (e.stack || e.message) || e)); };
  window.onerror = function (msg, file, line, col, err) {
    show(msg + '\n' + String(file || '').split('/').pop() + ':' + line + ':' + col + (err && err.stack ? '\n' + err.stack.split('\n').slice(0, 4).join('\n') : ''));
  };
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; show('Promise: ' + (r && (r.stack || r.message) || r)); });
  // If app.js never finished, say which scripts are missing.
  setTimeout(function () {
    if (window.App) return;
    var need = ['I18N', 'esc', 'Addons', 'Sync', 'Cloud', 'Store', 'Nav', 'Player', 'App'], miss = [];
    for (var i = 0; i < need.length; i++) if (!window[need[i]]) miss.push(need[i]);
    show('App did not start. Missing: ' + miss.join(', '));
  }, 6000);
  // Long-press-free way to see the log on a working app: press the blue button.
  document.addEventListener('keydown', function (e) { if (e.keyCode === 406) show('(manual) no error'); });
  bootStep('1 boot.js');
})();
