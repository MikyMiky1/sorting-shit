/* ============================================================
   sorting shit · motion
   The motion vocabulary of this site, in one place. Four ideas:
   a skeleton that resolves into the real content while something
   genuinely loads, an elastic pull at the ends of a panel that
   scrolls on its own, a hold-to-confirm ring in front of anything
   destructive, and a short stagger so a page of blocks arrives in
   reading order. Same easing family as the theme swap, nothing
   loops, nothing moves the page sideways, and every one of them is
   off under prefers-reduced-motion.
   ============================================================ */

const Motion = (function () {
  const EASE = 'cubic-bezier(.22,.61,.36,1)';

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- skeleton ----------
     Placeholder bars for a wait that is really happening. The caller
     replaces the whole block with the real content when it lands, so
     the skeleton never sits over something that is already there. */
  const WIDTHS = ['92%', '76%', '52%', '86%', '64%', '44%'];

  function skeleton(label, rows) {
    const n = rows || 3;
    let bars = '';
    for (let i = 0; i < n; i++) bars += '<i class="skel-row" style="width:' + WIDTHS[i % WIDTHS.length] + '"></i>';
    return '<div class="skel" role="status" aria-live="polite">' +
      '<span class="skel-label">' + label + '</span>' + bars +
      '</div>';
  }

  /* ---------- flow ----------
     Blocks and tiles rise in the order you read them. The delay is
     inline so the CSS stays one rule; fill-mode backwards means the
     animation leaves no transform behind when it ends, so hover
     lifts still work. */
  function flow(root) {
    if (reduced() || !root) return;
    const items = Array.prototype.slice.call(root.querySelectorAll('.tile, .block')).slice(0, 12);
    items.forEach(function (el, i) {
      el.style.animationDelay = (i * 26) + 'ms';
      el.classList.add('flow');
    });
  }

  /* ---------- a right answer ----------
     The question block reacts, the panel's hard shadow flashes green, and the
     burst gets one layer per level. Level 0 to 3 covers a run of twelve; a
     tenth in a row adds the yellow outline, which is a state, not a bigger
     animation, so it costs the same on question one hundred. */
  function win(card, level, perfect) {
    if (!card) return;
    const lv = Math.max(0, Math.min(3, level || 0));
    const panel = card.closest ? card.closest('.panel') : null;
    card.classList.remove('win', 'win-1', 'win-2', 'win-3', 'win-perfect');
    void card.offsetWidth;
    card.classList.add('win', 'win-' + lv);
    if (perfect) card.classList.add('win-perfect');
    if (panel) {
      panel.classList.remove('win-flash', 'win-perfect');
      void panel.offsetWidth;
      panel.classList.add('win-flash');
      if (perfect) panel.classList.add('win-perfect');
    }
    const r = card.getBoundingClientRect();
    if (typeof burst === 'function') {
      burst(r.left + r.width / 2, r.top + Math.min(r.height * 0.4, 140), lv + (perfect ? 1 : 0));
    }
    setTimeout(function () {
      card.classList.remove('win', 'win-1', 'win-2', 'win-3', 'win-perfect');
      if (panel) panel.classList.remove('win-flash', 'win-perfect');
    }, 980);
  }

  /* ---------- a wrong answer ----------
     Nothing shakes, nothing flashes. The question block settles a hair and
     comes back, which is all a study tool should say about a miss. */
  function deflate(card) {
    if (!card) return;
    card.classList.remove('deflate');
    void card.offsetWidth;
    card.classList.add('deflate');
    setTimeout(function () { card.classList.remove('deflate'); }, 420);
  }

  /* ---------- a counter that just changed ---------- */
  function tick(el) {
    if (!el || reduced()) return;
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
    setTimeout(function () { el.classList.remove('tick'); }, 460);
  }

  /* ---------- elastic overscroll ----------
     Only inside a panel that scrolls on its own. The panel keeps its
     scroll position; its first child is what moves, by a damped
     amount, and springs back on release. Vertical only. */
  function elastic(scroller, opts) {
    if (reduced() || !scroller || scroller.dataset.elastic === 'on') return;
    if (!scroller.firstElementChild) return;
    scroller.dataset.elastic = 'on';
    // looked up every time: the panel re-renders its own children
    const inner = function () { return scroller.firstElementChild; };
    const max = (opts && opts.max) || 46;
    let pull = 0, dragging = false, startY = 0, timer = null;

    const overflow = function () { return scroller.scrollHeight - scroller.clientHeight > 2; };
    const atTop = function () { return scroller.scrollTop <= 0; };
    const atEnd = function () { return scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1; };

    function paint(next) {
      const box = inner();
      if (!box) return;
      pull = Math.max(-max, Math.min(max, next));
      box.style.transition = 'none';
      box.style.transform = pull ? 'translateY(' + (pull * 0.45).toFixed(1) + 'px)' : '';
    }
    function release() {
      const box = inner();
      if (!pull || !box) return;
      box.style.transition = 'transform .5s ' + EASE;
      box.style.transform = '';
      pull = 0;
    }

    scroller.addEventListener('wheel', function (e) {
      if (!overflow() || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const top = atTop() && e.deltaY < 0;
      const end = atEnd() && e.deltaY > 0;
      if (!top && !end) { if (pull) release(); return; }
      e.preventDefault();
      paint(pull - e.deltaY * 0.55);
      clearTimeout(timer);
      timer = setTimeout(release, 110);
    }, { passive: false });

    scroller.addEventListener('touchstart', function (e) {
      if (!overflow() || e.touches.length !== 1) return;
      dragging = true;
      startY = e.touches[0].clientY;
    }, { passive: true });

    scroller.addEventListener('touchmove', function (e) {
      if (!dragging) return;
      const dy = e.touches[0].clientY - startY;
      if ((atTop() && dy > 0) || (atEnd() && dy < 0)) {
        if (e.cancelable) e.preventDefault();
        paint(dy);
      } else if (pull) {
        paint(0);
      }
    }, { passive: false });

    function stop() {
      if (!dragging) return;
      dragging = false;
      release();
    }
    scroller.addEventListener('touchend', stop);
    scroller.addEventListener('touchcancel', stop);
  }

  /* ---------- hold to confirm ----------
     The button fills a ring for a second and only then does the thing.
     A tap, a click, or letting go early does nothing, which is the
     whole point: it stands in front of actions that cannot be undone.
     Holding Enter or Space works the same way for a keyboard. */
  function hold(btn, opts) {
    if (!btn) return;
    const ms = (opts && opts.ms) || 900;
    let raf = null, started = 0, fired = false;

    function set(v) { btn.style.setProperty('--hold', v.toFixed(3)); }

    function tick() {
      const p = Math.min(1, (performance.now() - started) / ms);
      set(p);
      if (p >= 1) { finish(); return; }
      raf = requestAnimationFrame(tick);
    }

    function finish() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      fired = true;
      set(1);
      btn.classList.remove('holding');
      btn.classList.add('held');
      if (typeof Sound !== 'undefined') Sound.play('hold');
      if (opts && opts.onConfirm) opts.onConfirm(btn);
      setTimeout(function () {
        btn.classList.remove('held');
        set(0);
        fired = false;
      }, 380);
    }

    function cancel() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      if (fired) return;
      btn.classList.remove('holding');
      set(0);
    }

    function start() {
      if (btn.disabled || raf || fired) return;
      btn.classList.add('holding');
      started = performance.now();
      set(0);
      raf = requestAnimationFrame(tick);
    }

    btn.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      start();
    });
    btn.addEventListener('pointerup', function () {
      // a frame callback can be throttled (a background tab, a heavy page), so
      // the clock decides as well: a full hold completes on release regardless
      if (raf && performance.now() - started >= ms) { finish(); return; }
      cancel();
    });
    btn.addEventListener('pointerleave', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('blur', cancel);
    btn.addEventListener('keydown', function (e) {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); }
    });
    btn.addEventListener('keyup', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (raf && performance.now() - started >= ms) { finish(); return; }
      cancel();
    });
    // a plain click is never the confirmation
    btn.addEventListener('click', function (e) {
      if (!fired) { e.preventDefault(); e.stopPropagation(); }
    });
    btn.setAttribute('title', 'Press and hold for about a second');
  }

  return {
    reduced: reduced, skeleton: skeleton, flow: flow, elastic: elastic, hold: hold,
    win: win, deflate: deflate, tick: tick,
  };
})();
