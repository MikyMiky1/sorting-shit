/* sorting shit · ragdoll
   One physics layer under every 2D linked structure on the site: the binary
   search tree, the singly and doubly linked lists, the graph lab and the AVL
   tree. Nodes are masses, edges are springs, and every node leans back toward
   the place the layout gave it. Drag any node and the chain wobbles behind it,
   then settles.

   Two ways in, one engine:
     <svg data-rd="svg">  nodes are groups marked data-rd-node, edges lines
     <div data-rd="dom">  nodes are ordinary elements, moved off their slot

   mode="home"  the node springs back to its layout position (trees, lists)
   mode="stay"  the node keeps where you drop it (the graph, which you arrange)

   With prefers-reduced-motion the drag still works and nothing wobbles. */

const Ragdoll = (function () {
  const P = {
    substeps: 2,     // physics steps per frame
    stiff: 0.24,     // how hard an edge pulls its two ends together
    home: 0.06,      // how hard a node leans back to its layout place
    damp: 0.9,       // velocity kept per substep
    stopV: 0.05,     // px per substep that counts as still
    stopD: 0.6,      // px from home that counts as settled
    maxV: 24,        // a node never moves faster than this in one substep
    grab: 1.6        // grab radius as a multiple of the node radius
  };

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- the engine ----------
     Spring-mass with position projection: the edges and the home pull are
     applied to the positions each substep, and the leftover movement becomes
     the next substep's velocity. That is what makes a node overshoot and
     settle instead of easing politely into place. */
  function Engine(scene) {
    const nodes = scene.nodes, edges = scene.edges, byId = {};
    nodes.forEach(n => { byId[n.id] = n; n.vx = 0; n.vy = 0; n.ox = n.x; n.oy = n.y; });
    let raf = 0, drag = null, dead = false;

    function wake() { if (!dead && !raf && !reduced()) raf = requestAnimationFrame(tick); }
    function halt() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    function step() {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.pinned) { n.x = n.tx; n.y = n.ty; n.vx = 0; n.vy = 0; continue; }
        n.ox = n.x; n.oy = n.y;
        const sp = Math.hypot(n.vx, n.vy);
        if (sp > P.maxV) { n.vx = n.vx / sp * P.maxV; n.vy = n.vy / sp * P.maxV; }
        n.x += n.vx; n.y += n.vy;
      }
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i], a = byId[e.a], b = byId[e.b];
        if (!a || !b) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const corr = (d - e.rest) * P.stiff;
        const ux = dx / d, uy = dy / d;
        if (!a.pinned && !b.pinned) {
          a.x += ux * corr * 0.5; a.y += uy * corr * 0.5;
          b.x -= ux * corr * 0.5; b.y -= uy * corr * 0.5;
        } else if (!a.pinned) { a.x += ux * corr; a.y += uy * corr; }
        else if (!b.pinned) { b.x -= ux * corr; b.y -= uy * corr; }
      }
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.pinned) continue;
        n.x += (n.hx - n.x) * P.home;
        n.y += (n.hy - n.y) * P.home;
        n.vx = (n.x - n.ox) * P.damp;
        n.vy = (n.y - n.oy) * P.damp;
      }
    }

    function still() {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.pinned) return false;
        if (Math.hypot(n.vx, n.vy) > P.stopV) return false;
        if (Math.hypot(n.x - n.hx, n.y - n.hy) > P.stopD) return false;
      }
      return true;
    }

    function tick() {
      raf = 0;
      if (dead) return;
      for (let s = 0; s < P.substeps; s++) step();
      if (still()) { settle(); return; }
      scene.paint();
      wake();
    }

    /* the last inch: when the wobble is gone, put every node exactly on its
       home so nothing is left a fraction of a pixel off */
    function settle() {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.pinned) return;
        n.x = n.hx; n.y = n.hy; n.vx = 0; n.vy = 0;
      }
      scene.paint();
    }

    function grab(n) { drag = n; n.pinned = true; n.tx = n.x; n.ty = n.y; }
    function move(x, y) {
      if (!drag) return;
      drag.tx = x; drag.ty = y;
      if (reduced()) { drag.x = x; drag.y = y; scene.paint(); return; }
      wake();
    }
    function drop() {
      if (!drag) return null;
      const n = drag; drag = null;
      n.pinned = false;
      if (reduced()) { n.x = n.hx; n.y = n.hy; n.vx = 0; n.vy = 0; scene.paint(); }
      wake();
      return n;
    }

    return {
      nodes, edges, byId,
      wake, halt, grab, move, drop,
      paint: scene.paint,
      dragging: () => !!drag,
      destroy() { dead = true; halt(); }
    };
  }

  /* ---------- one scene per host ---------- */
  function attach(host) {
    const kind = host.getAttribute('data-rd') || 'svg';
    const mode = host.getAttribute('data-rd-mode') || 'home';
    const state = host._rdState || (host._rdState = {});
    const nodes = [], edges = [];
    let toScene, paint, originOf;

    if (kind === 'svg') {
      const svg = host;
      svg.querySelectorAll('[data-rd-node]').forEach(g => {
        const id = g.getAttribute('data-rd-node');
        const hx = parseFloat(g.getAttribute('data-x'));
        const hy = parseFloat(g.getAttribute('data-y'));
        if (!isFinite(hx) || !isFinite(hy)) return;
        const prev = state[id];
        nodes.push({ id, el: g, hx, hy, bx: hx, by: hy, x: prev ? prev.x : hx, y: prev ? prev.y : hy });
      });
      const byId = {};
      nodes.forEach(n => { byId[n.id] = n; });
      svg.querySelectorAll('[data-rd-edge]').forEach(line => {
        const a = byId[line.getAttribute('data-a')], b = byId[line.getAttribute('data-b')];
        if (!a || !b) return;
        const label = line.parentNode ? line.parentNode.querySelector('text') : null;
        const midX = (a.hx + b.hx) / 2, midY = (a.hy + b.hy) / 2;
        edges.push({
          a: a.id, b: b.id, el: line, label,
          lx: label ? (parseFloat(label.getAttribute('x')) || midX) - midX : 0,
          ly: label ? (parseFloat(label.getAttribute('y')) || midY) - midY : 0,
          rest: Math.hypot(a.hx - b.hx, a.hy - b.hy)
        });
      });
      paint = () => {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.el.setAttribute('transform', 'translate(' + (n.x - n.bx).toFixed(2) + ' ' + (n.y - n.by).toFixed(2) + ')');
          state[n.id] = { x: n.x, y: n.y };
        }
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const a = byId[e.a], b = byId[e.b];
          e.el.setAttribute('x1', a.x.toFixed(2)); e.el.setAttribute('y1', a.y.toFixed(2));
          e.el.setAttribute('x2', b.x.toFixed(2)); e.el.setAttribute('y2', b.y.toFixed(2));
          if (e.label) {
            e.label.setAttribute('x', ((a.x + b.x) / 2 + e.lx).toFixed(2));
            e.label.setAttribute('y', ((a.y + b.y) / 2 + e.ly).toFixed(2));
          }
        }
      };
      toScene = ev => {
        if (svg.createSVGPoint && svg.getScreenCTM) {
          const p = svg.createSVGPoint();
          p.x = ev.clientX; p.y = ev.clientY;
          const m = svg.getScreenCTM();
          if (m) { const q = p.matrixTransform(m.inverse()); return { x: q.x, y: q.y }; }
        }
        const r = svg.getBoundingClientRect();
        return { x: ev.clientX - r.left, y: ev.clientY - r.top };
      };
      originOf = () => ({ x: 0, y: 0 });
      /* the SVG scales with the page, so the grab goes to the nearest node
         centre inside its own radius */
      host._rdGrabAt = ev => {
        const p = toScene(ev);
        let best = null, bestD = Infinity;
        nodes.forEach(n => {
          const d = Math.hypot(n.x - p.x, n.y - p.y);
          if (d < bestD) { bestD = d; best = n; }
        });
        const circle = best && best.el.querySelector('circle');
        const r = circle ? (parseFloat(circle.getAttribute('r')) || 17) : 17;
        return bestD <= r * P.grab ? best : null;
      };
    } else {
      /* DOM nodes: the physics runs in the offset from each node's laid-out
         slot, so the flex row keeps its shape and only the nodes move. */
      const els = Array.from(host.querySelectorAll('[data-rd-node]'));
      const slotOf = el => {
        const t = el.style.translate;
        el.style.translate = 'none';
        const r = el.getBoundingClientRect();
        el.style.translate = t || '';
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      };
      els.forEach((el, i) => {
        const id = el.getAttribute('data-rd-node') || String(i);
        const prev = state[id];
        nodes.push({ id, el, slot: slotOf(el), hx: 0, hy: 0, bx: 0, by: 0, x: prev ? prev.x : 0, y: prev ? prev.y : 0 });
      });
      for (let i = 1; i < nodes.length; i++) {
        edges.push({ a: nodes[i - 1].id, b: nodes[i].id, rest: 0 });
      }
      paint = () => {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.el.style.translate = n.x.toFixed(2) + 'px ' + n.y.toFixed(2) + 'px';
          state[n.id] = { x: n.x, y: n.y };
        }
      };
      toScene = ev => ({ x: ev.clientX, y: ev.clientY });
      originOf = n => {
        n.slot = slotOf(n.el);
        return n.slot;
      };
      host._rdGrabAt = ev => {
        const el = ev.target.closest ? ev.target.closest('[data-rd-node]') : null;
        if (!el || !host.contains(el)) return null;
        const id = el.getAttribute('data-rd-node');
        return nodes.find(n => n.id === id) || null;
      };
    }

    if (!nodes.length) return null;

    const engine = Engine({ nodes, edges, paint });
    engine.paint();

    let gx = 0, gy = 0, startX = 0, startY = 0, moved = false, held = null;

    /* the move and up listeners sit on the window for the length of the drag:
       whatever the pointer is over, and even when the node slides out from
       under it, the node keeps following until the finger comes up */
    function onMove(ev) {
      if (!held) return;
      const p = toScene(ev), o = originOf(held);
      if (!moved && Math.hypot(p.x - startX, p.y - startY) > 3) moved = true;
      engine.move(p.x - o.x - gx, p.y - o.y - gy);
    }

    /* a native drag would cancel the pointer stream halfway through, which
       reads as the node freezing under your finger */
    host.addEventListener('dragstart', ev => ev.preventDefault());
    host.addEventListener('selectstart', ev => ev.preventDefault());

    host.addEventListener('pointerdown', ev => {
      const n = host._rdGrabAt(ev);
      if (!n) return;
      const p = toScene(ev), o = originOf(n);
      gx = p.x - o.x - n.x; gy = p.y - o.y - n.y;
      startX = p.x; startY = p.y;
      moved = false;
      held = n;
      engine.grab(n);
      if (n.el.classList) n.el.classList.add('rd-grab');
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', drop, true);
      window.addEventListener('pointercancel', drop, true);
      ev.preventDefault();
    });

    const drop = () => {
      const n = engine.drop();
      held = null;
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', drop, true);
      window.removeEventListener('pointercancel', drop, true);
      if (!n) return;
      if (n.el.classList) n.el.classList.remove('rd-grab');
      if (moved) host._rdDraggedAt = Date.now();
      if (mode === 'stay') {
        /* the graph is a thing you arrange: where you drop it is the new home,
           and the edges take their length from there */
        n.hx = n.x; n.hy = n.y;
        edges.forEach(e => {
          if (e.a !== n.id && e.b !== n.id) return;
          const other = engine.byId[e.a === n.id ? e.b : e.a];
          if (other) e.rest = Math.hypot(n.hx - other.hx, n.hy - other.hy);
        });
        engine.paint();
      }
    };
    return engine;
  }

  /* ---------- public ---------- */
  function sync(root) {
    if (!root) return;
    const hosts = [];
    if (root.matches && root.matches('[data-rd]')) hosts.push(root);
    if (root.querySelectorAll) root.querySelectorAll('[data-rd]').forEach(h => hosts.push(h));
    hosts.forEach(host => {
      if (host._rd) host._rd.destroy();
      host._rd = attach(host);
    });
  }

  function dragged(host) {
    return !!host && Date.now() - (host._rdDraggedAt || 0) < 320;
  }

  function positions(host) {
    const out = {};
    if (host && host._rd) host._rd.nodes.forEach(n => { out[n.id] = { x: n.x, y: n.y }; });
    return out;
  }

  return { sync, dragged, positions, reduced, P };
})();
