/* cover-zoom.js
 *
 * Press and hold a cover to see the art at its own size. Lifted verbatim from
 * the inline script on /blog/, with two changes so one copy can serve more
 * than one page: it binds to the document rather than to a .shelf container,
 * and it treats both .shelf-tile and .cover as a tile. The hubs use .cover.
 *
 * The listing pages still carry their own inline copy. When there is time
 * they should drop it and load this instead; until then do not edit one
 * without the other.
 */
// Press and hold a cover to see the art full size. Tap still opens the post,
  // which is the reason this is a hold and not a tap: the tile already has a
  // job. The pages after the first have no shelf, and this does nothing there.
  (function () {
    var shelf = document;
    var TILE = '.shelf-tile, .cover';
    if (!document.querySelector(TILE)) return;

    var HOLD = 420;   // long enough not to fire on a slow tap
    var SLOP = 12;    // a press that travels this far was a scroll
    var timer = null, opened = false, fromTouch = false, startX = 0, startY = 0;
    var box = null, pic = null, cap = null, lastFocus = null;

    function build() {
      box = document.createElement('div');
      box.className = 'tile-zoom';
      box.hidden = true;
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Cover, full size');
      box.tabIndex = -1;
      var fig = document.createElement('figure');
      pic = document.createElement('img');
      pic.alt = '';
      cap = document.createElement('figcaption');
      fig.appendChild(pic);
      fig.appendChild(cap);
      box.appendChild(fig);
      document.body.appendChild(box);
      box.addEventListener('click', close);
    }

    function open(tile) {
      if (!box) build();
      var small = tile.querySelector('img');
      var full = tile.getAttribute('data-full');
      var title = tile.getAttribute('aria-label') || tile.getAttribute('title') || '';
      // The tile's own cut is already decoded, so it paints at once and the
      // full one replaces it when it arrives. Nobody watches a dark rectangle.
      pic.src = (small && (small.currentSrc || small.src)) || full || '';
      pic.alt = title;
      if (full && full !== pic.getAttribute('src')) {
        var big = new Image();
        big.onload = function () { if (!box.hidden) pic.src = full; };
        big.src = full;
      }
      cap.textContent = title;
      var hint = document.createElement('span');
      hint.className = 'dismiss';
      hint.textContent = 'Tap anywhere to close';
      cap.appendChild(hint);
      lastFocus = document.activeElement;
      box.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      box.focus();
    }

    function close() {
      if (!box || box.hidden) return;
      box.hidden = true;
      document.documentElement.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function cancel() { clearTimeout(timer); timer = null; }

    function tileFrom(node) {
      while (node && node !== document) {
        if (node.closest) return node.closest(TILE);
        node = node.parentNode;
      }
      return null;
    }

    shelf.addEventListener('pointerdown', function (e) {
      var tile = tileFrom(e.target);
      if (!tile) return;
      fromTouch = e.pointerType !== 'mouse';
      opened = false;
      startX = e.clientX;
      startY = e.clientY;
      cancel();
      timer = setTimeout(function () { opened = true; open(tile); }, HOLD);
    });
    shelf.addEventListener('pointermove', function (e) {
      if (!timer) return;
      if (Math.abs(e.clientX - startX) > SLOP || Math.abs(e.clientY - startY) > SLOP) cancel();
    });
    shelf.addEventListener('pointerup', cancel);
    shelf.addEventListener('pointercancel', cancel);
    shelf.addEventListener('pointerleave', cancel);

    // The press that opened the zoom must not also follow the link.
    shelf.addEventListener('click', function (e) {
      if (!opened) return;
      e.preventDefault();
      opened = false;
    });
    // Suppressed for touch only. A right-click on a desktop keeps its menu.
    shelf.addEventListener('contextmenu', function (e) { if (fromTouch) e.preventDefault(); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') close();
    });
  })();
