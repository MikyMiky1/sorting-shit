/* ============================================================
   sorting shit · 3D explorer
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

  let TREE = layout(buildTree(VALUES));
  let liveValues = VALUES.slice();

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
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    colours = {
      fg: light ? '#141016' : '#fff6e8',
      ink: light ? '#fffaf0' : '#141016',
      line: light ? '#4b4149' : '#fff6e8',
      grid: light ? '#141016' : '#fff6e8',
      ring: ['#ff1f8f', '#00d9ff', '#ffd400', '#ff6a00', '#00c46a'],
      accent: '#ff1f8f',
    };
  }

  /* In light mode the viewport is cream, so the two sentinel colours swap:
     whatever was ink becomes paper and whatever was paper becomes ink. Brand
     colours are left alone. */
  function mapCol(c) {
    if (!c) return c;
    const k = String(c).toLowerCase();
    if (k === '#fff6e8' || k === '#ded4e2') return colours.fg;
    if (k === '#141016' || k === '#0b0a0f' || k === '#111014') return colours.ink;
    return c;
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
      '<span class="hud-cell"><b>camera</b> x ' + cam.x.toFixed(1) + ' · y ' + cam.y.toFixed(1) + ' · z ' + cam.z.toFixed(1) + '</span>' +
      '<span class="hud-cell"><b>turned</b> ' + deg + '°</span>' +
      '<span class="hud-cell hud-focus"><b>focused node</b> ' + n.v + ' · depth ' + n.depth + '</span>';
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

  function rebuild(values) {
    liveValues = values.slice();
    TREE = layout(buildTree(values));
    focusIndex = 0;
    target = null;
    Object.assign(cam, HOME);
    paintFocus();
    paintHud();
  }

  function mount(host) {
    if (!host) return;
    wrap = host;
    const demo = VALUES.join(', ');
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
      '<form class="viz-custom" data-3d-custom novalidate>' +
        '<div class="viz-custom-row">' +
          '<label class="viz-custom-label" for="threeValues">Your own numbers</label>' +
          '<input id="threeValues" class="viz-custom-input" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="' + demo + '" data-3d-input aria-describedby="threeValues-msg">' +
          '<button class="btn sm primary" type="submit">Use mine</button>' +
          '<button class="btn sm" type="button" data-3d-example>Example</button>' +
        '</div>' +
        '<p class="viz-custom-msg" id="threeValues-msg" data-3d-msg role="status" aria-live="polite"></p>' +
      '</form>' +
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


    const form = wrap.querySelector('[data-3d-custom]');
    if (form) {
      const input = wrap.querySelector('[data-3d-input]');
      const msg = wrap.querySelector('[data-3d-msg]');
      const say = (text, ok) => {
        msg.textContent = text;
        msg.className = 'viz-custom-msg ' + (ok ? 'ok' : 'bad');
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      };
      form.addEventListener('submit', e => {
        e.preventDefault();
        const res = Viz.parseList(input.value, { algo: 'tree3d' });
        if (!res.ok) { say(res.error, false); return; }
        rebuild(res.values);
        input.value = res.values.join(', ');
        say(res.note + ' The tree was rebuilt from your values in the order you gave them.', true);
      });
      const ex = wrap.querySelector('[data-3d-example]');
      if (ex) ex.addEventListener('click', () => {
        input.value = '';
        rebuild(VALUES);
        say('Back to the built-in example: ' + VALUES.join(', ') + '.', true);
      });
    }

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


  /* ============================================================
     Shared 3D stage
     One renderer for every visualiser, so a sort, a stack, a hash
     table and a graph all fly the same way the tree does: same
     perspective camera, same orbit and zoom, same HUD, same focus.
     ============================================================ */
  const Stage = (function () {
    const PALETTE = {
      cmp: '#ffd400', swap: '#ff6a00', done: '#00c46a', pivot: '#ff1f8f',
      hit: '#00d9ff', cur: '#00d9ff', vis: '#ffd400', path: '#ff1f8f',
      dim: '#3a3340', window: '#00c46a', push: '#ff6a00', pop: '#ff1f8f',
      found: '#00c46a', miss: '#ff1f8f', mark: '#ffd400',
    };
    const colour = s => PALETTE[s] || '#8b7d95';

    const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
    const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
    const norm = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };

    function mount(host, opts) {
      opts = opts || {};
      const box = document.createElement('div');
      box.className = 's3d';
      box.innerHTML =
        '<div class="s3d-view">' +
        '<canvas class="s3d-canvas" aria-hidden="true"></canvas>' +
        '<div class="s3d-hud" aria-hidden="true"></div>' +
        '<div class="s3d-btns">' +
          '<button class="btn sm" type="button" data-s3d="l" aria-label="Orbit left">◀</button>' +
          '<button class="btn sm" type="button" data-s3d="r" aria-label="Orbit right">▶</button>' +
          '<button class="btn sm" type="button" data-s3d="in" aria-label="Zoom in">+</button>' +
          '<button class="btn sm" type="button" data-s3d="out" aria-label="Zoom out">−</button>' +
          '<button class="btn sm" type="button" data-s3d="reset" aria-label="Reset the view">reset</button>' +
        '</div>' +
        '</div>' +
        '<p class="s3d-cap" role="status"></p>';
      host.appendChild(box);
      const canvas = box.querySelector('.s3d-canvas');
      const hudEl = box.querySelector('.s3d-hud');
      const capEl = box.querySelector('.s3d-cap');
      const ctx = canvas.getContext('2d');
      let scene = { nodes: [], lines: [], grid: false };
      const cam = { x: 0, y: 1.5, z: 15, yaw: 0, pitch: -0.2 };
      const home = Object.assign({}, cam);
      let raf = 0, W = 0, H = 0, dpr = 1, fitted = false, pointers = new Map(), pinch = 0, last = 0, tick = 0;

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
        if (z < 0.35) return null;
        return { x: cx + (dot(rel, b.right) / z) * f, y: cy - (dot(rel, b.up) / z) * f, z, s: f / z };
      }
      function resize() {
        // the canvas takes its layout size from CSS; only the backing store is
        // set here, or measuring the box would feed its own height back in
        const r = canvas.getBoundingClientRect();
        const w = Math.max(220, Math.round(r.width));
        const h = Math.max(200, Math.round(r.height));
        if (w === W && h === H) return;
        W = w; H = h;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      function fit() {
        const pts = scene.nodes.map(n => ({ x: n.x, y: n.y, z: n.z || 0 }))
          .concat(scene.lines.reduce((acc, l) => acc.concat([l.a, l.b]), []));
        if (!pts.length) return;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
        pts.forEach(p => {
          minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
          minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
        });
        const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
        const spanX = Math.max(maxX - minX, 2), spanY = Math.max(maxY - minY, 2);
        const span = Math.max(spanX, spanY, Math.max(minZ * 0 + (maxZ - minZ), 2));
        const fov = 1.05;
        const depth = Math.max(maxZ - minZ, 0);
        const dist = Math.max(spanX / fov * 1.5, spanY / fov * 1.25) + depth * 0.9 + 3.2;
        home.x = cx; home.y = cy; home.z = cz + dist;
        home.yaw = 0; home.pitch = -0.06;
        Object.assign(cam, home);
        fitted = true;
      }
      function draw() {
        if (!ctx || !W || !H) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = colours.ink;
        ctx.fillRect(0, 0, W, H);
        const b = basis(), f = Math.min(W, H) * 1.05, cx = W / 2, cy = H / 2 + Math.min(46, H * 0.1);

        if (scene.grid) {
          const R = 7;
          for (let i = -R; i <= R; i += 2) {
            const a = project({ x: -R, y: 0, z: i }, b, f, cx, cy);
            const c = project({ x: R, y: 0, z: i }, b, f, cx, cy);
            const d = project({ x: i, y: 0, z: -R }, b, f, cx, cy);
            const e = project({ x: i, y: 0, z: R }, b, f, cx, cy);
            ctx.strokeStyle = colours.grid;
            ctx.globalAlpha = 0.07;
            ctx.lineWidth = 1;
            if (a && c) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke(); }
            if (d && e) { ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke(); }
            ctx.globalAlpha = 1;
          }
        }

        scene.lines.forEach(l => {
          const A = project(l.a, b, f, cx, cy), B = project(l.b, b, f, cx, cy);
          if (!A || !B) return;
          ctx.beginPath();
          ctx.moveTo(A.x, A.y);
          ctx.lineTo(B.x, B.y);
          ctx.strokeStyle = l.c ? mapCol(l.c) : colours.line;
          ctx.globalAlpha = l.alpha == null ? 0.55 : l.alpha;
          ctx.lineWidth = Math.max(1, ((l.w || 2) * ((A.s + B.s) / 2)) / 26);
          ctx.stroke();
          ctx.globalAlpha = 1;
        });

        const ns = scene.nodes.map(n => ({ n, p: project({ x: n.x, y: n.y, z: n.z || 0 }, b, f, cx, cy) }))
          .filter(o => o.p).sort((a, z) => z.p.z - a.p.z);
        ns.forEach(({ n, p }) => {
          const r = Math.max(5, Math.min(34, (n.r || 0.4) * p.s));
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fillStyle = mapCol(n.c || '#8b7d95');
          ctx.fill();
          ctx.lineWidth = n.on ? 4 : 2.5;
          ctx.strokeStyle = n.on ? colours.fg : '#000';
          ctx.stroke();
          if (n.on) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
            ctx.strokeStyle = '#ff1f8f';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          if (n.label != null && r >= 5.5) {
            ctx.fillStyle = mapCol(n.text || '#111014');
            ctx.font = '800 ' + Math.max(9, Math.min(19, r * 0.95)) + 'px ui-monospace, Menlo, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(n.label), p.x, p.y + 1);
          }
        });

        if (++tick % 8 === 0) {
          const deg = Math.round((-cam.yaw * 180 / Math.PI + 360) % 360);
          hudEl.innerHTML = '<span class="hud-cell"><b>camera</b> x ' + cam.x.toFixed(1) + ' · y ' + cam.y.toFixed(1) + ' · z ' + cam.z.toFixed(1) + '</span>' +
            '<span class="hud-cell"><b>turned</b> ' + deg + '°</span>' +
            (scene.focus ? '<span class="hud-cell hud-focus"><b>focused</b> ' + scene.focus + '</span>' : '');
        }
      }
      function loop(now) {
        raf = requestAnimationFrame(loop);
        if (box.offsetParent === null || document.hidden) { last = now; return; }
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;
        if (!W) resize();
        if (orbit && dt) {
          cam.yaw += orbit.dir * dt * 1.4;
        }
        draw();
      }
      let orbit = null;

      // drag to orbit, wheel and pinch to zoom
      canvas.addEventListener('pointerdown', e => {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
        orbit = null;
        if (pointers.size === 2) {
          const [a, b] = Array.from(pointers.values());
          pinch = Math.hypot(a.x - b.x, a.y - b.y);
        }
      });
      canvas.addEventListener('pointermove', e => {
        const prev = pointers.get(e.pointerId);
        if (!prev) return;
        const now = { x: e.clientX, y: e.clientY };
        pointers.set(e.pointerId, now);
        if (pointers.size === 2) {
          const [a, b] = Array.from(pointers.values());
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch) zoom((1 - Math.max(0.5, Math.min(2, pinch / d))) * 4);
          pinch = d;
          return;
        }
        const dx = now.x - prev.x, dy = now.y - prev.y;
        cam.yaw -= dx * 0.007;
        cam.pitch = Math.max(-1.2, Math.min(1.2, cam.pitch - dy * 0.006));
      });
      const release = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = 0; };
      canvas.addEventListener('pointerup', release);
      canvas.addEventListener('pointercancel', release);
      canvas.addEventListener('pointerleave', release);
      function zoom(amount) {
        const b = basis();
        cam.x += b.fwd.x * amount; cam.y += b.fwd.y * amount; cam.z += b.fwd.z * amount;
      }
      canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.max(-1.4, Math.min(1.4, e.deltaY * 0.01))); }, { passive: false });
      box.querySelectorAll('[data-s3d]').forEach(btn => {
        const k = btn.dataset.s3d;
        if (k === 'l' || k === 'r') {
          const start = e => { e.preventDefault(); orbit = { dir: k === 'l' ? -1 : 1 }; };
          const end = () => { orbit = null; };
          btn.addEventListener('pointerdown', start);
          btn.addEventListener('pointerup', end);
          btn.addEventListener('pointerleave', end);
          btn.addEventListener('pointercancel', end);
          btn.addEventListener('click', () => { cam.yaw += (k === 'l' ? -1 : 1) * 0.35; });
        } else if (k === 'in') btn.addEventListener('click', () => zoom(1.4));
        else if (k === 'out') btn.addEventListener('click', () => zoom(-1.4));
        else btn.addEventListener('click', () => { Object.assign(cam, home); orbit = null; });
      });
      if (window.ResizeObserver) new ResizeObserver(resize).observe(box);
      window.addEventListener('resize', resize);
      resize();
      last = performance.now();
      raf = requestAnimationFrame(loop);

      return {
        update(next, caption) {
          const prevCount = (scene.nodes || []).length;
          scene = next || { nodes: [], lines: [] };
          const count = (scene.nodes || []).length;
          // new data, a different number of things to show: frame it again
          if (!fitted || count !== prevCount) fit();
          if (caption != null) capEl.textContent = caption;
        },
        refit() { fitted = false; fit(); },
        destroy() {
          cancelAnimationFrame(raf);
          raf = 0;
          window.removeEventListener('resize', resize);
          box.remove();
        },
      };
    }
    return { mount, colour };
  })();

  /* ---------- scene adapters: frame data in, 3D points out ---------- */
  const Scenes = (function () {
    const C = Stage.colour;

    function bars(fr) {
      const arr = (fr.arr || []).slice();
      const n = Math.max(arr.length, 1);
      const max = Math.max.apply(null, arr.concat([1]));
      const span = 9, gap = span / n;
      const nodes = [], lines = [];
      arr.forEach((v, i) => {
        const h = 0.6 + (v / max) * 4.6;
        const x = (i - (n - 1) / 2) * gap;
        const st = fr.hi && fr.hi[i];
        lines.push({ a: { x, y: 0, z: 0 }, b: { x, y: h, z: 0 }, w: Math.max(10, gap * 12), c: C(st), alpha: 0.95 });
        nodes.push({ x, y: h + 0.55, z: 0, r: 0.5, c: '#141016', label: v, text: '#fff6e8' });
      });
      lines.push({ a: { x: -span / 2 - 0.4, y: 0, z: 0 }, b: { x: span / 2 + 0.4, y: 0, z: 0 }, w: 2, c: '#4a4256', alpha: 1 });
      return { nodes, lines, focus: fr.cap || null };
    }

    function cells(fr) {
      const arr = (fr.arr || []).slice();
      const n = Math.max(arr.length, 1);
      const span = 9, gap = span / n;
      const nodes = [], lines = [];
      arr.forEach((v, i) => {
        const x = (i - (n - 1) / 2) * gap;
        const st = fr.hi && fr.hi[i];
        lines.push({ a: { x, y: -0.4, z: 0 }, b: { x, y: 0.4, z: 0 }, w: Math.max(10, gap * 12), c: C(st), alpha: 0.95 });
        nodes.push({ x, y: 0, z: 0, r: 0.42, c: '#141016', label: v, text: '#fff6e8' });
        nodes.push({ x, y: -1.05, z: 0, r: 0.26, c: '#4a4256', label: i, text: '#fff6e8' });
      });
      return { nodes, lines, focus: fr.cap || null };
    }

    function list(fr) {
      const items = (fr.nodes || fr.arr || []).slice();
      const n = Math.max(items.length, 1);
      const nodes = [], lines = [];
      items.forEach((v, i) => {
        const x = (i - (n - 1) / 2) * 2.4;
        const st = fr.hi && fr.hi[i];
        nodes.push({ x, y: 0, z: 0, r: 0.46, c: C(st) || '#8b7d95', label: v, text: '#111014', on: st === 'cur' });
        if (i < items.length - 1) lines.push({ a: { x: x + 0.5, y: 0, z: 0 }, b: { x: x + 1.9, y: 0, z: 0 }, w: 2.4, c: '#fff6e8', alpha: 0.7 });
      });
      nodes.push({ x: (n - 1) / 2 * 2.4 + 1.2, y: 0, z: 0, r: 0.26, c: '#4a4256', label: '∅', text: '#fff6e8' });
      return { nodes, lines, focus: fr.cap || null };
    }

    function stack(fr) {
      const items = (fr.items || []).slice();
      const nodes = [], lines = [];
      items.forEach((v, i) => {
        const st = fr.hi && fr.hi[i];
        const y = i * 1.15;
        lines.push({ a: { x: -1.9, y, z: 0 }, b: { x: 1.9, y, z: 0 }, w: 11, c: C(st) || '#4a4256', alpha: 0.95 });
        nodes.push({ x: 2.4, y, z: 0, r: 0.3, c: '#141016', label: v, text: '#fff6e8' });
        if (i === fr.top) nodes.push({ x: -2.7, y, z: 0, r: 0.2, c: '#ff1f8f', label: 'top', text: '#fff6e8' });
      });
      lines.push({ a: { x: -2.1, y: -0.4, z: 0 }, b: { x: 2.1, y: -0.4, z: 0 }, w: 3, c: '#fff6e8', alpha: 0.5 });
      return { nodes, lines, focus: fr.cap || null };
    }

    function queue(fr) {
      const slots = (fr.slots || []).slice();
      const n = Math.max(slots.length, 1);
      const nodes = [], lines = [];
      const R = 4.2;
      slots.forEach((v, i) => {
        const a = (i / n) * Math.PI * 2;
        const x = Math.sin(a) * R, z = Math.cos(a) * R;
        const isHead = i === fr.head, isTail = i === fr.tail;
        const st = i === fr.act ? 'mark' : '';
        nodes.push({ x, y: 0, z, r: 0.5, c: C(st) || (v == null ? '#2b2533' : '#8b7d95'), label: v == null ? '·' : v, text: '#111014', on: isHead });
        nodes.push({ x: x * 1.22, y: -0.9, z: z * 1.22, r: 0.22, c: isHead ? '#ff1f8f' : (isTail ? '#00d9ff' : '#3a3340'), label: isHead ? 'head' : (isTail ? 'tail' : i), text: '#fff6e8' });
      });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
        lines.push({ a: { x: Math.sin(a) * R, y: 0, z: Math.cos(a) * R }, b: { x: Math.sin(b) * R, y: 0, z: Math.cos(b) * R }, w: 1.6, c: '#fff6e8', alpha: 0.35 });
      }
      return { nodes, lines, focus: fr.cap || null, grid: false };
    }

    function hash(fr) {
      const buckets = fr.buckets || [];
      const n = Math.max(buckets.length, 1);
      const nodes = [], lines = [];
      const gap = 9 / n;
      buckets.forEach((chain, i) => {
        const x = (i - (n - 1) / 2) * gap;
        nodes.push({ x, y: 1.5, z: 0, r: 0.3, c: i === fr.act ? '#ffd400' : '#4a4256', label: i, text: '#fff6e8', on: i === fr.act });
        chain.forEach((k, j) => {
          const y = 0.4 - j * 1.1;
          nodes.push({ x, y, z: 0, r: 0.4, c: '#00d9ff', label: k, text: '#111014' });
          if (j > 0) lines.push({ a: { x, y: y + 1.1 + 0.42, z: 0 }, b: { x, y: y + 0.42, z: 0 }, w: 2, c: '#fff6e8', alpha: 0.5 });
        });
        if (!chain.length) lines.push({ a: { x, y: 1.2, z: 0 }, b: { x, y: -0.2, z: 0 }, w: 1.4, c: '#3a3340', alpha: 0.6 });
      });
      return { nodes, lines, focus: fr.cap || null };
    }

    function tree(fr) {
      const t = fr.tree;
      if (!t) return { nodes: [], lines: [] };
      const ns = t.nodes || [];
      const mid = (ns.length - 1) / 2;
      const pos = {};
      const nodes = [], lines = [];
      ns.forEach(n => {
        const x = (n.x - mid) * 1.9;
        const y = -n.d * 1.5;
        const z = (n.d % 2 ? 0.7 : -0.7);
        pos[n.px + ':' + n.py] = { x, y, z };
        const st = fr.hi && fr.hi[n.v];
        nodes.push({ x, y, z, r: 0.42, c: C(st) || '#8b7d95', label: n.v, text: '#111014', on: st === 'vis' });
      });
      (t.edges || []).forEach(e => {
        const a = pos[e.x1 + ':' + e.y1], b = pos[e.x2 + ':' + e.y2];
        if (a && b) lines.push({ a, b, w: 2, c: '#fff6e8', alpha: 0.5 });
      });
      return { nodes, lines, focus: fr.cap || null };
    }

    function graph(step, g, weightLabels) {
      const n = g.nodes.length;
      const pos = {};
      const nodes = [], lines = [];
      g.nodes.forEach((nd, i) => {
        const a = (i / n) * Math.PI * 2;
        const R = 4.6;
        pos[nd.id] = { x: Math.sin(a) * R, y: (i % 2 ? 0.9 : -0.9), z: Math.cos(a) * R };
      });
      g.edges.forEach(e => {
        const A = pos[e.a], B = pos[e.b];
        const on = step.edge && ((step.edge.a === e.a && step.edge.b === e.b) || (step.edge.a === e.b && step.edge.b === e.a));
        const taken = step.taken && step.taken.some(t => (t.a === e.a && t.b === e.b) || (t.a === e.b && t.b === e.a));
        lines.push({ a: A, b: B, w: on ? 5 : (taken ? 4 : 2.4), c: taken ? '#00c46a' : (on ? '#ffd400' : '#fff6e8'), alpha: taken || on ? 0.95 : 0.4 });
        if (weightLabels) nodes.push({ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 + 0.45, z: (A.z + B.z) / 2, r: 0.26, c: '#141016', label: e.w, text: '#ffd400' });
      });
      g.nodes.forEach(nd => {
        const p = pos[nd.id];
        const st = step.cur === nd.id ? 'cur' : ((step.visited || []).indexOf(nd.id) !== -1 ? 'done' : ((step.frontier || []).indexOf(nd.id) !== -1 ? 'vis' : ''));
        nodes.push({ x: p.x, y: p.y, z: p.z, r: 0.55, c: C(st) || '#8b7d95', label: nd.label, text: '#111014', on: step.cur === nd.id });
      });
      return { nodes, lines, focus: step.log || null, grid: false };
    }

    return { bars, cells, list, stack, queue, hash, tree, graph };
  })();

  return { mount, stop, VALUES, TREE, Stage, Scenes };
})();
