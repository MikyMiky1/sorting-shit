/* ============================================================
   DataLab · 3D explorer
   A binary search tree laid out as a real 3D cone: one ring per
   depth level, radius growing with depth, nodes at 3D points and
   edges drawn between parents and children. The camera is a
   free-fly perspective camera: position, yaw and pitch, so what
   you see is genuine perspective projection, not flat boxes with
   a transform on them.

   Controls: W A S D or the arrow keys to move, Q and E for down
   and up, drag to orbit, wheel or pinch to zoom, [ and ] to jump
   between nodes, Home for the root, R to reset the camera.
   ============================================================ */

const ThreeD = (function () {

  const VALUES = [50, 30, 70, 20, 40, 60, 80, 35, 65];

  /* ---------- the tree ---------- */
  function buildTree(values) {
    let root = null;
    values.forEach(v => {
      if (!root) { root = { v, l: null, r: null }; return; }
      let cur = root;
      while (true) {
        if (v < cur.v) { if (!cur.l) { cur.l = { v, l: null, r: null }; return; } cur = cur.l; }
        else if (v > cur.v) { if (!cur.r) { cur.r = { v, l: null, r: null }; return; } cur = cur.r; }
        else return;
      }
    });
    return root;
  }

  function layout(root) {
    const nodes = [], edges = [];
    const byDepth = [];
    const walk = (n, d, parent) => {
      if (!n) return;
      walk(n.l, d + 1, n);
      const node = { v: n.v, depth: d, parent: parent ? parent.v : null, node: n };
      node.inorder = nodes.length;
      nodes.push(node);
      (byDepth[d] = byDepth[d] || []).push(node);
      walk(n.r, d + 1, n);
    };
    walk(root, 0, null);

    byDepth.forEach((ring, d) => {
      const R = d === 0 ? 0 : 1.45 + d * 1.05;
      const y = -d * 1.55;
      ring.forEach((node, i) => {
        const a = (i / ring.length) * Math.PI * 2 + d * 0.72;
        node.x = Math.sin(a) * R;
        node.y = y;
        node.z = Math.cos(a) * R;
        node.children = [];
      });
    });
    nodes.forEach(n => { if (n.parent != null) { const p = nodes.find(m => m.v === n.parent); if (p) p.children.push(n.v); } });
    nodes.forEach(n => {
      if (n.parent == null) return;
      const p = nodes.find(m => m.v === n.parent);
      if (p) edges.push({ a: p, b: n });
    });
    return { nodes, edges, byDepth };
  }

  const TREE = layout(buildTree(VALUES));

  /* ---------- camera ---------- */
  const HOME = { x: 0, y: -2.3, z: 10.4, yaw: 0, pitch: -0.03 };
  const cam = Object.assign({}, HOME);
  let target = null;      // camera glide target {x,y,z,yaw,pitch}
  let focusIndex = TREE.nodes.findIndex(n => n.parent == null);
  let raf = 0, last = 0, frames = 0;
  let canvas, ctx, hud, focusPanel, wrap, W = 0, H = 0, dpr = 1;
  let colours = null;
  const keys = Object.create(null);
  const pointers = new Map();
  let pinchStart = 0, reduced = false;

  /* The scene is its own dark viewport in both themes, the way a 3D
     viewport is in any editor. The panel around it follows the theme. */
  function readColours() {
    colours = {
      fg: '#fff6e8', ink: '#141016',
      ring: ['#ff1f8f', '#00d9ff', '#ffd400', '#ff6a00', '#00c46a'],
      accent: '#ff1f8f',
    };
  }

  /* ---------- maths ---------- */
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const norm = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
  const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

  function basis() {
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const fwd = { x: -Math.sin(cam.yaw) * cp, y: sp, z: -Math.cos(cam.yaw) * cp };
    const right = norm(cross(fwd, { x: 0, y: 1, z: 0 }));
    const up = cross(right, fwd);
    return { fwd, right, up };
  }

  function project(p, b, f, cx, cy) {
    const rel = sub(p, cam);
    const z = dot(rel, b.fwd);
    if (z < 0.2) return null;
    const x = dot(rel, b.right), y = dot(rel, b.up);
    return { x: cx + (x / z) * f, y: cy - (y / z) * f, z, s: f / z };
  }

  /* ---------- drawing ---------- */
  function draw() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = colours.ink;
    ctx.fillRect(0, 0, W, H);

    const b = basis();
    const f = Math.min(W, H) * 1.15;
    const cx = W / 2, cy = H / 2;

    // floor rings, so the scene reads as 3D space rather than a flat picture
    ctx.lineWidth = 1;
    for (let d = 0; d < TREE.byDepth.length; d++) {
      const R = d === 0 ? 0 : 1.45 + d * 1.05;
      if (!R) continue;
      const y = -d * 1.55;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const p = project({ x: Math.sin(a) * R, y, z: Math.cos(a) * R }, b, f, cx, cy);
        if (p) pts.push(p);
      }
      if (pts.length > 2) {
        ctx.beginPath();
        pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.strokeStyle = colours.fg;
        ctx.globalAlpha = 0.10;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // edges, far to near
    const drawn = TREE.nodes.map(n => ({ n, p: project(n, b, f, cx, cy) }));
    drawn.sort((a, z) => (z.p ? z.p.z : 0) - (a.p ? a.p.z : 0));
    const at = v => drawn.find(d => d.n.v === v);
    TREE.edges.forEach(e => {
      const A = at(e.a.v), B = at(e.b.v);
      if (!A || !B || !A.p || !B.p) return;
      ctx.beginPath();
      ctx.moveTo(A.p.x, A.p.y);
      ctx.lineTo(B.p.x, B.p.y);
      ctx.strokeStyle = colours.fg;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = Math.max(1, 2 * ((A.p.s + B.p.s) / 2) / 26);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // nodes, far to near
    drawn.forEach(({ n, p }) => {
      if (!p) return;
      const r = Math.max(11, Math.min(34, p.s * 0.30));
      const on = TREE.nodes[focusIndex] === n;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = colours.ring[Math.min(n.depth, colours.ring.length - 1)];
      ctx.fill();
      ctx.lineWidth = on ? 4 : 3;
      ctx.strokeStyle = on ? colours.fg : '#000';
      ctx.stroke();
      if (on) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
        ctx.strokeStyle = colours.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#111014';
      ctx.font = '700 ' + Math.max(10, Math.min(20, r * 0.85)) + 'px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(n.v), p.x, p.y + 1);
    });
  }

  /* ---------- hud + focus text ---------- */
  function pathTo(v) {
    const out = [];
    const root = TREE.nodes.find(n => n.parent == null);
    let cur = root && root.node;
    while (cur) {
      out.push(cur.v);
      if (cur.v === v) break;
      cur = v < cur.v ? cur.l : cur.r;
    }
    return out;
  }

  function describe(n) {
    const kids = [];
    if (n.node.l) kids.push(n.node.l.v + ' on the left');
    if (n.node.r) kids.push(n.node.r.v + ' on the right');
    const parent = n.parent == null ? 'It is the root' : 'Its parent is ' + n.parent;
    const where = n.parent == null ? '' : (n.v < n.parent ? ' (smaller than its parent, so it hangs on the left)' : ' (bigger than its parent, so it hangs on the right)');
    const path = pathTo(n.v).join(' → ');
    return {
      title: 'Node ' + n.v,
      body: 'Depth ' + n.depth + ', ' + (kids.length ? 'children: ' + kids.join(' and ') : 'no children, so it is a leaf') + '. ' +
            parent + where + '. In sorted order it is number ' + (n.inorder + 1) + ' of ' + TREE.nodes.length +
            '. Path from the root: ' + path + '.',
    };
  }

  let hudTick = 0;
  function paintHud() {
    if (!hud) return;
    if (++hudTick % 6) return;
    const n = TREE.nodes[focusIndex];
    const deg = Math.round((-cam.yaw * 180 / Math.PI + 360) % 360);
    hud.innerHTML =
      '<span class="hud-cell"><b>x</b> ' + cam.x.toFixed(1) + '</span>' +
      '<span class="hud-cell"><b>y</b> ' + cam.y.toFixed(1) + '</span>' +
      '<span class="hud-cell"><b>z</b> ' + cam.z.toFixed(1) + '</span>' +
      '<span class="hud-cell"><b>yaw</b> ' + deg + '°</span>' +
      '<span class="hud-cell hud-focus"><b>focus</b> ' + n.v + ' · depth ' + n.depth + '</span>';
  }

  function paintFocus() {
    if (!focusPanel) return;
    const n = TREE.nodes[focusIndex];
    const d = describe(n);
    focusPanel.innerHTML =
      '<h3>' + d.title + '</h3>' +
      '<p>' + d.body + '</p>' +
      '<p class="three-nav"><button class="btn sm" data-3d="prev">← previous node</button>' +
      '<button class="btn sm" data-3d="next">next node →</button>' +
      '<button class="btn sm" data-3d="root">jump to root</button></p>';
    focusPanel.querySelectorAll('[data-3d]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = btn.dataset['3d'];
        if (k === 'prev') moveFocus(-1);
        else if (k === 'next') moveFocus(1);
        else { focusIndex = 0; flyToFocus(); }
      });
    });
  }

  /* ---------- camera moves ---------- */
  function flyToFocus() {
    const n = TREE.nodes[focusIndex];
    const out = Math.hypot(n.x, n.z);
    const dist = 3.1;
    const px = n.x + (out > 0.001 ? n.x / out : 0) * dist;
    const pz = n.z + (out > 0.001 ? n.z / out : 1) * dist;
    const py = n.y + 0.95;
    const dx = n.x - px, dy = n.y - py, dz = n.z - pz;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    target = { x: px, y: py, z: pz, yaw, pitch };
    if (reduced) { Object.assign(cam, target); target = null; }
    paintFocus();
  }

  function moveFocus(step) {
    focusIndex = (focusIndex + step + TREE.nodes.length) % TREE.nodes.length;
    flyToFocus();
  }

  /* ---------- input ---------- */
  function onKey(e, down) {
    const k = e.key;
    const map = { w: 'f', W: 'f', ArrowUp: 'f', s: 'b', S: 'b', ArrowDown: 'b', a: 'l', A: 'l', ArrowLeft: 'l', d: 'r', D: 'r', ArrowRight: 'r', q: 'dn', Q: 'dn', e: 'up', E: 'up' };
    if (map[k]) { keys[map[k]] = down; e.preventDefault(); return; }
    if (!down) return;
    if (k === '[' || k === ',') { moveFocus(-1); e.preventDefault(); }
    else if (k === ']' || k === '.') { moveFocus(1); e.preventDefault(); }
    else if (k === 'Home') { focusIndex = 0; flyToFocus(); e.preventDefault(); }
    else if (k === 'r' || k === 'R') { Object.assign(cam, HOME); target = null; e.preventDefault(); }
  }

  function step(dt) {
    const b = basis();
    const speed = 4.2 * dt;
    let moved = false;
    const go = (vec, s) => { cam.x += vec.x * s; cam.y += vec.y * s; cam.z += vec.z * s; moved = true; };
    if (keys.f) go(b.fwd, speed);
    if (keys.b) go(b.fwd, -speed);
    if (keys.l) go(b.right, -speed);
    if (keys.r) go(b.right, speed);
    if (keys.up) { cam.y += speed; moved = true; }
    if (keys.dn) { cam.y -= speed; moved = true; }
    if (moved) target = null;

    if (target) {
      const t = Math.min(1, dt * 5.5);
      cam.x += (target.x - cam.x) * t;
      cam.y += (target.y - cam.y) * t;
      cam.z += (target.z - cam.z) * t;
      cam.yaw += (target.yaw - cam.yaw) * t;
      cam.pitch += (target.pitch - cam.pitch) * t;
      if (Math.abs(target.x - cam.x) + Math.abs(target.y - cam.y) + Math.abs(target.z - cam.z) < 0.02) target = null;
    }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (++frames > 3) step(dt);
    draw();
    paintHud();
  }

  function resize() {
    if (!wrap || !canvas) return;
    const stageEl = wrap.querySelector('.three-stage');
    const r = (stageEl || wrap).getBoundingClientRect();
    W = Math.max(220, Math.round(r.width));
    H = Math.max(240, Math.round(r.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }

  function mount(host) {
    if (!host) return;
    wrap = host;
    wrap.innerHTML =
      '<div class="three-stage" tabindex="0" role="application" aria-label="3D binary search tree. Use W A S D or the arrow keys to move, drag to orbit, scroll to zoom, bracket keys to jump between nodes.">' +
        '<canvas class="three-canvas"></canvas>' +
        '<div class="three-hud" aria-hidden="true"></div>' +
        '<div class="three-hint">drag to orbit · scroll or pinch to zoom · W A S D or arrows to fly</div>' +
      '</div>' +
      '<div class="three-pad" role="group" aria-label="Move the camera">' +
        '<button class="btn sm" data-move="f" aria-label="Move forward">▲</button>' +
        '<div class="three-pad-row">' +
          '<button class="btn sm" data-move="l" aria-label="Move left">◀</button>' +
          '<button class="btn sm" data-move="b" aria-label="Move back">▼</button>' +
          '<button class="btn sm" data-move="r" aria-label="Move right">▶</button>' +
        '</div>' +
        '<div class="three-pad-row">' +
          '<button class="btn sm" data-move="up" aria-label="Move up">up</button>' +
          '<button class="btn sm" data-move="dn" aria-label="Move down">down</button>' +
          '<button class="btn sm" data-reset aria-label="Reset the camera">reset</button>' +
        '</div>' +
      '</div>' +
      '<div class="three-focus" aria-live="polite"></div>';

    canvas = wrap.querySelector('.three-canvas');
    hud = wrap.querySelector('.three-hud');
    focusPanel = wrap.querySelector('.three-focus');
    ctx = canvas.getContext('2d');
    readColours();
    resize();

    const stage = wrap.querySelector('.three-stage');

    const nudge = k => {
      const b = basis(), d = 0.55;
      const dir = k === 'f' ? b.fwd : k === 'b' ? { x: -b.fwd.x, y: -b.fwd.y, z: -b.fwd.z }
        : k === 'l' ? { x: -b.right.x, y: -b.right.y, z: -b.right.z }
        : k === 'r' ? b.right
        : k === 'up' ? { x: 0, y: 1, z: 0 } : { x: 0, y: -1, z: 0 };
      cam.x += dir.x * d; cam.y += dir.y * d; cam.z += dir.z * d;
      target = null;
    };
    const hold = (btn, k) => {
      const on = e => { e.preventDefault(); keys[k] = true; };
      const off = () => { keys[k] = false; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('pointercancel', off);
      // a tap on a phone has no hold time, so it gets a single small step
      btn.addEventListener('click', () => nudge(k));
    };
    wrap.querySelectorAll('[data-move]').forEach(btn => hold(btn, btn.dataset.move));
    const resetBtn = wrap.querySelector('[data-reset]');
    if (resetBtn) resetBtn.addEventListener('click', () => { Object.assign(cam, HOME); target = null; });

    // orbit + pinch on the stage
    stage.addEventListener('pointerdown', e => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      stage.focus({ preventScroll: true });
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    stage.addEventListener('pointermove', e => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const now = { x: e.clientX, y: e.clientY };
      pointers.set(e.pointerId, now);
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchStart) { const k = Math.max(0.5, Math.min(2, pinchStart / d)); zoom((1 - k) * 4); }
        pinchStart = d;
        return;
      }
      const dx = now.x - prev.x, dy = now.y - prev.y;
      cam.yaw -= dx * 0.006;
      cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch - dy * 0.005));
      target = null;
    });
    const up = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchStart = 0; };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', up);

    const zoom = amount => {
      const b = basis();
      cam.x += b.fwd.x * amount;
      cam.y += b.fwd.y * amount;
      cam.z += b.fwd.z * amount;
      target = null;
    };
    stage.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.max(-1.6, Math.min(1.6, e.deltaY * 0.012))); }, { passive: false });

    reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    window.addEventListener('keydown', e => { if (document.body.dataset.view === '3d') onKey(e, true); });
    window.addEventListener('keyup', e => { if (document.body.dataset.view === '3d') onKey(e, false); });
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(wrap.querySelector('.three-stage'));

    paintFocus();
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ctx = null;
    wrap = null;
  }

  return { mount, stop, VALUES, TREE };
})();
