// Remote control: spatial D-pad navigation between elements with class "f", Magic Remote pointer hover focus,
// webOS Back (461) and media keys. Screens can take keys first through Nav.handler.
(function () {
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, ESC: 27, BKSP: 8,
    PLAY: 415, PAUSE: 19, PLAYPAUSE: 179, STOP: 413, REW: 412, FF: 417 };
  var current = null;
  var Nav = { KEY: KEY, handler: null, onBack: null };

  function visible(el) {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function scope() { return $('.modal') || $('#player') || $('#app'); }
  Nav.focus = function (el, noScroll) {
    if (!el) return;
    $$('.focus').forEach(function (x) { if (x !== el) x.classList.remove('focus'); });
    if (current && current !== el) { current.classList.remove('focus'); var oh = current.closest('.search-box'); if (oh) oh.classList.remove('on'); }
    var host = el.closest('.search-box'); if (host) host.classList.add('on');
    current = el; el.classList.add('focus');
    if (el.tagName === 'INPUT') { /* OK opens the keyboard */ } else if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
    if (!noScroll) reveal(el);
    if (el.onfocusin2) el.onfocusin2();
  };
  Nav.current = function () { return current && document.body.contains(current) ? current : null; };
  Nav.first = function (sel) {
    var el = sel ? $(sel, scope()) : null;
    if (!el) el = $$('.f', scope()).filter(visible)[0];
    Nav.focus(el);
  };
  // keep the focused card on screen: rows scroll horizontally, the page scrolls vertically
  function reveal(el) {
    var track = el.closest('.track');
    if (track) {
      var tr = track.getBoundingClientRect(), r = el.getBoundingClientRect(), pad = 80;
      if (r.left < tr.left + pad) track.scrollLeft -= (tr.left + pad - r.left);
      else if (r.right > tr.right - pad) track.scrollLeft += (r.right - (tr.right - pad));
    }
    var page = el.closest('.scroll');
    if (page) {
      var pr = page.getBoundingClientRect(), er = (el.closest('.row') || el).getBoundingClientRect();
      if (el.closest('.hero')) page.scrollTop = 0;
      else if (er.top < pr.top + 60) page.scrollTop -= (pr.top + 60 - er.top);
      else if (er.bottom > pr.bottom - 40) page.scrollTop += (er.bottom - (pr.bottom - 40));
    }
  }
  function move(dir) {
    var cur = Nav.current();
    var all = $$('.f', scope()).filter(visible);
    if (!cur || all.indexOf(cur) < 0) { Nav.focus(all[0]); return; }
    // explicit group movement: inside a row, left/right stay in the row
    var c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
    var best = null, bestScore = Infinity;
    var inRail = !!cur.closest('.rail'), vert = dir === 'up' || dir === 'down';
    all.forEach(function (el) {
      if (el === cur) return;
      if (vert && !!el.closest('.rail') !== inRail) return; // up/down never jumps between the rail and the page
      var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var dx = x - cx, dy = y - cy, main, cross;
      if (dir === 'left') { if (r.right > c.left + 4 && dx >= -4) return; main = -dx; cross = Math.abs(dy); }
      if (dir === 'right') { if (r.left < c.right - 4 && dx <= 4) return; main = dx; cross = Math.abs(dy); }
      if (dir === 'up') { if (r.bottom > c.top + 4 && dy >= -4) return; main = -dy; cross = Math.abs(dx); }
      if (dir === 'down') { if (r.top < c.bottom - 4 && dy <= 4) return; main = dy; cross = Math.abs(dx); }
      if (main <= 0) return;
      // vertical moves favour the element nearest in line, horizontal moves stay in the same row
      var score = (dir === 'up' || dir === 'down') ? main + cross * 0.6 : main + cross * 3;
      if (score < bestScore) { bestScore = score; best = el; }
    });
    if (best && !inRail && best.closest('.rail')) best = $('.rail .sel') || best; // entering the rail lands on the open tab
    if (best) Nav.focus(best);
    return !!best;
  }
  Nav.move = move;

  var lastBack = 0;
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    var inInput = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (k === KEY.BACK || k === KEY.ESC || (k === KEY.BKSP && !inInput)) {
      e.preventDefault();
      if (Date.now() - lastBack < 250) return; lastBack = Date.now();
      if (inInput) { document.activeElement.blur(); return; }
      if (Nav.handler && Nav.handler(e, 'back') === true) return;
      if (Nav.onBack) Nav.onBack();
      return;
    }
    if (Nav.handler && Nav.handler(e) === true) { e.preventDefault(); return; }
    if (inInput && (k === KEY.LEFT || k === KEY.RIGHT)) return; // move the caret
    var dir = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' }[k];
    if (dir) { e.preventDefault(); if (inInput) document.activeElement.blur(); move(dir); return; }
    if (k === KEY.OK) {
      var cur = Nav.current(); if (!cur) return;
      e.preventDefault();
      if (cur.tagName === 'INPUT') { cur.focus(); return; }
      cur.click();
    }
  }, true);
  // Magic Remote / mouse pointer: hovering focuses (without scrolling), click activates
  document.addEventListener('mouseover', function (e) {
    var el = e.target.closest ? e.target.closest('.f') : null;
    if (el && el !== current && scope().contains(el)) Nav.focus(el, true);
  });
  // webOS hides/shows the pointer; nothing else needed
  window.Nav = Nav;
})();
