/* ============================================================
   DataLab · labs
   Pages that are not a step-through of one algorithm. Each lab is
   a self-contained module with its own mount().
   ============================================================ */

const Labs = (function () {

  const align = (n, a) => Math.ceil(n / a) * a;
  const hex = (n, w) => '0x' + (n >>> 0).toString(16).toUpperCase().padStart(w || 8, '0');

  function bytesOf(value, size, little) {
    const out = [];
    for (let i = 0; i < size; i++) {
      const shift = little ? i * 8 : (size - 1 - i) * 8;
      out.push(Math.floor(value / Math.pow(2, shift)) & 0xff);
    }
    return out;
  }

  /* ============================================================
     MEMORY VISUALISER
     Real layout arithmetic: offsets, padding, alignment, endianness.
     ============================================================ */
  const Memory = (function () {
    const STRUCT = {
      name: 'Node',
      fields: [
        { name: 'id', type: 'int', size: 4, align: 4, value: 42 },
        { name: 'weight', type: 'double', size: 8, align: 8, value: 0 },
        { name: 'tag', type: 'char', size: 1, align: 1, value: 120 },
        { name: 'next', type: 'Node *', size: 8, align: 8, value: 0 },
      ],
    };
    const STACK_VARS = [
      { name: 'a', type: 'int', size: 4, align: 4, value: 42 },
      { name: 'p', type: 'Node *', size: 8, align: 8, value: 0x55a02f40 },
      { name: 'c', type: 'char', size: 1, align: 1, value: 120 },
      { name: 'd', type: 'double', size: 8, align: 8, value: 0 },
    ];
    const STACK_BASE = 0x7ffd1a00;
    const HEAP_BASE = 0x55a02f40;

    function layout(fields, base) {
      let at = 0;
      const rows = fields.map(f => {
        const offset = align(at, f.align);
        const pad = offset - at;
        const row = Object.assign({}, f, { offset, pad, addr: base + offset });
        at = offset + f.size;
        return row;
      });
      const structAlign = fields.reduce((m, f) => Math.max(m, f.align), 1);
      const size = align(at, structAlign);
      return { rows, size, tailPad: size - at, align: structAlign };
    }

    function regionHTML(title, subtitle, layoutObj, little, showPad) {
      const parts = layoutObj.rows.map(r => ({
        name: r.name, type: r.type, addr: r.addr, size: r.size, pad: r.pad,
        bytes: bytesOf(r.value || 0, r.size, little),
      }));
      const start = parts.length ? parts[0].addr : 0;
      const cells = [];
      for (let i = 0; i < layoutObj.size; i++) {
        const addr = start + i;
        const owner = parts.find(p => addr >= p.addr && addr < p.addr + p.size);
        cells.push({ addr, owner });
      }
      let html = '<div class="mem-region"><div class="mem-region-head"><b>' + title + '</b><span>' + subtitle + '</span></div><div class="mem-grid">';
      for (let i = 0; i < cells.length; i += 8) {
        const row = cells.slice(i, i + 8);
        html += '<div class="mem-row"><span class="mem-addr">' + hex(row[0].addr) + '</span>';
        row.forEach(c => {
          const isPad = !c.owner;
          const txt = isPad ? (showPad ? '··' : '  ') : c.owner.bytes[c.addr - c.owner.addr].toString(16).toUpperCase().padStart(2, '0');
          html += '<span class="mem-byte ' + (isPad ? 'pad' : 'owned') + '" title="' + (c.owner ? c.owner.name + ' · ' + c.owner.type : 'padding') + '">' + txt + '</span>';
        });
        html += '</div>';
      }
      html += '</div><div class="mem-legend">' + parts.map(p => '<span class="mem-chip">' + p.name + ' <b>' + p.type + '</b> @ ' + hex(p.addr) + (p.pad ? ' <em>+' + p.pad + ' pad</em>' : '') + '</span>').join('') + '</div></div>';
      return html;
    }

    function tableHTML(layoutObj) {
      const fieldBytes = layoutObj.rows.reduce((n, r) => n + r.size, 0);
      return '<div class="table-wrap"><table><thead><tr><th>field</th><th class="mono">type</th><th class="mono">offset</th><th class="mono">padding before</th><th class="mono">address</th></tr></thead><tbody>' +
        layoutObj.rows.map(r => '<tr><td>' + r.name + '</td><td class="mono">' + r.type + '</td><td class="mono">' + r.offset + '</td><td class="mono">' + (r.pad ? r.pad + ' bytes' : 'none') + '</td><td class="mono">' + hex(r.addr) + '</td></tr>').join('') +
        '</tbody></table></div>' +
        '<p class="mem-note">sizeof(Node) = <b>' + layoutObj.size + '</b> bytes, alignment ' + layoutObj.align + '. The fields themselves add up to ' + fieldBytes +
        ' bytes, so ' + (layoutObj.size - fieldBytes) + ' bytes are padding the compiler inserted to keep every field on its own alignment.</p>';
    }

    function mount(host) {
      const s = { little: true, showPad: true, struct: layout(STRUCT.fields, HEAP_BASE), stack: layout(STACK_VARS, STACK_BASE) };
      const paint = () => {
        host.innerHTML =
          '<div class="mem-controls">' +
            '<div class="mem-toggle"><span>byte order</span>' +
              '<button class="btn sm' + (s.little ? ' primary' : '') + '" data-endian="little">little endian</button>' +
              '<button class="btn sm' + (!s.little ? ' primary' : '') + '" data-endian="big">big endian</button>' +
            '</div>' +
            '<button class="btn sm' + (s.showPad ? ' primary' : '') + '" data-pad>padding ' + (s.showPad ? 'shown' : 'hidden') + '</button>' +
          '</div>' +
          regionHTML('Stack frame', 'grows down · ' + hex(STACK_BASE), s.stack, s.little, s.showPad) +
          regionHTML('Heap block', 'new Node · ' + hex(HEAP_BASE), s.struct, s.little, s.showPad) +
          '<div class="mem-pointer">p stores ' + hex(HEAP_BASE) + ', so it points at the heap block. The pointer itself is 8 bytes on the stack.</div>' +
          tableHTML(s.struct) +
          '<div class="callout info"><div><b>Same bytes, two readings.</b> The int 42 is 2A 00 00 00 on a little endian machine and 00 00 00 2A on a big endian one. Flip the toggle above and watch every multi-byte field reverse while the char and the padding stay put.</div></div>';
        host.querySelectorAll('[data-endian]').forEach(b => b.addEventListener('click', () => { s.little = b.dataset.endian === 'little'; paint(); }));
        const pad = host.querySelector('[data-pad]');
        if (pad) pad.addEventListener('click', () => { s.showPad = !s.showPad; paint(); });
      };
      paint();
    }

    return { mount, layout, STRUCT, STACK_VARS, STACK_BASE, HEAP_BASE };
  })();


  /* ============================================================
     GRAPH PLAYGROUND
     Drag nodes, then run BFS, DFS, Dijkstra or Kruskal on the graph
     you built. Every run is a list of real steps: the frontier, the
     visited set, the distance table and the edge being examined.
     ============================================================ */
  const Graph = (function () {
    const W = 420, H = 320;

    function seed() {
      const n = 8, nodes = [], edges = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        nodes.push({ id: i, label: String.fromCharCode(65 + i), x: W / 2 + Math.cos(a) * 118, y: H / 2 + Math.sin(a) * 118 });
      }
      [[0,1,4],[0,2,2],[1,3,5],[2,3,8],[2,4,10],[3,5,6],[4,5,3],[5,6,1],[6,7,7],[4,7,4],[1,6,9]].forEach(([a,b,w]) => edges.push({ a, b, w }));
      return { nodes, edges };
    }

    function neighbours(g, id) {
      const out = [];
      g.edges.forEach(e => {
        if (e.a === id) out.push({ to: e.b, w: e.w, edge: e });
        else if (e.b === id) out.push({ to: e.a, w: e.w, edge: e });
      });
      return out.sort((x, y) => x.w - y.w);
    }

    function bfs(g, start) {
      const steps = [], seen = new Set([start]), q = [start];
      steps.push({ frontier: q.slice(), visited: [...seen], cur: start, log: 'queue starts with ' + g.nodes[start].label, edge: null });
      while (q.length) {
        const cur = q.shift();
        steps.push({ frontier: q.slice(), visited: [...seen], cur, log: 'dequeue ' + g.nodes[cur].label + ' and look at its neighbours', edge: null });
        neighbours(g, cur).forEach(nb => {
          if (seen.has(nb.to)) return;
          seen.add(nb.to); q.push(nb.to);
          steps.push({ frontier: q.slice(), visited: [...seen], cur, log: 'first time we see ' + g.nodes[nb.to].label + ', enqueue it', edge: nb.edge });
        });
      }
      steps.push({ frontier: [], visited: [...seen], cur: null, log: 'queue empty, ' + seen.size + ' nodes reached', edge: null });
      return steps;
    }

    function dfs(g, start) {
      const steps = [], seen = new Set(), st = [start];
      steps.push({ frontier: st.slice(), visited: [], cur: start, log: 'stack starts with ' + g.nodes[start].label, edge: null });
      while (st.length) {
        const cur = st.pop();
        if (seen.has(cur)) continue;
        seen.add(cur);
        steps.push({ frontier: st.slice(), visited: [...seen], cur, log: 'pop ' + g.nodes[cur].label + ' and mark it visited', edge: null });
        neighbours(g, cur).slice().reverse().forEach(nb => {
          if (seen.has(nb.to)) return;
          st.push(nb.to);
          steps.push({ frontier: st.slice(), visited: [...seen], cur, log: 'push ' + g.nodes[nb.to].label, edge: nb.edge });
        });
      }
      steps.push({ frontier: [], visited: [...seen], cur: null, log: 'stack empty, ' + seen.size + ' nodes reached', edge: null });
      return steps;
    }

    function dijkstra(g, start) {
      const dist = {}, prev = {}, done = new Set();
      g.nodes.forEach(n => { dist[n.id] = Infinity; });
      dist[start] = 0;
      const steps = [];
      steps.push({ frontier: [start], visited: [], cur: start, dist: Object.assign({}, dist), log: 'dist[' + g.nodes[start].label + '] = 0, everything else is infinity', edge: null });
      while (done.size < g.nodes.length) {
        let best = null;
        g.nodes.forEach(n => { if (!done.has(n.id) && dist[n.id] < Infinity && (best === null || dist[n.id] < dist[best])) best = n.id; });
        if (best === null) break;
        done.add(best);
        steps.push({ frontier: g.nodes.filter(n => !done.has(n.id) && dist[n.id] < Infinity).map(n => n.id), visited: [...done], cur: best, dist: Object.assign({}, dist), log: 'settle ' + g.nodes[best].label + ' at distance ' + dist[best], edge: null });
        neighbours(g, best).forEach(nb => {
          if (done.has(nb.to)) return;
          const alt = dist[best] + nb.w;
          if (alt < dist[nb.to]) {
            dist[nb.to] = alt; prev[nb.to] = best;
            steps.push({ frontier: g.nodes.filter(n => !done.has(n.id) && dist[n.id] < Infinity).map(n => n.id), visited: [...done], cur: best, dist: Object.assign({}, dist), log: 'relax ' + g.nodes[best].label + '→' + g.nodes[nb.to].label + ': ' + alt + ' is shorter, update it', edge: nb.edge });
          } else {
            steps.push({ frontier: g.nodes.filter(n => !done.has(n.id) && dist[n.id] < Infinity).map(n => n.id), visited: [...done], cur: best, dist: Object.assign({}, dist), log: 'edge to ' + g.nodes[nb.to].label + ' costs ' + alt + ', no improvement', edge: nb.edge });
          }
        });
      }
      steps.push({ frontier: [], visited: [...done], cur: null, dist: Object.assign({}, dist), log: 'every reachable node settled', edge: null });
      return steps;
    }

    function kruskal(g) {
      const parent = {};
      g.nodes.forEach(n => { parent[n.id] = n.id; });
      const find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
      const sorted = g.edges.slice().sort((x, y) => x.w - y.w);
      const steps = [], taken = [];
      steps.push({ frontier: [], visited: [], cur: null, taken: [], log: 'sort the ' + sorted.length + ' edges by weight and walk them in order', edge: null });
      let total = 0;
      sorted.forEach(e => {
        const ra = find(e.a), rb = find(e.b);
        if (ra !== rb) {
          parent[ra] = rb; taken.push(e); total += e.w;
          steps.push({ frontier: [], visited: [], cur: null, taken: taken.slice(), log: 'take ' + g.nodes[e.a].label + '–' + g.nodes[e.b].label + ' (' + e.w + '), total ' + total, edge: e });
        } else {
          steps.push({ frontier: [], visited: [], cur: null, taken: taken.slice(), log: 'skip ' + g.nodes[e.a].label + '–' + g.nodes[e.b].label + ' (' + e.w + '), it would make a cycle', edge: e });
        }
      });
      steps.push({ frontier: [], visited: [], cur: null, taken: taken.slice(), log: 'minimum spanning tree: ' + taken.length + ' edges, weight ' + total, edge: null });
      return steps;
    }

    function mount(host) {
      const g = seed();
      let steps = [], at = 0, timer = null, algo = 'bfs', start = 0, drag = null, selected = null;

      const view = () => steps[at] || { frontier: [], visited: [], cur: null, dist: null, taken: null, log: 'pick an algorithm and press play', edge: null };

      function paint() {
        const v = view();
        const stateOf = id => {
          if (v.taken) return 'mst';
          if (v.cur === id) return 'cur';
          if ((v.visited || []).indexOf(id) !== -1) return 'done';
          if ((v.frontier || []).indexOf(id) !== -1) return 'front';
          return '';
        };
        const edgeOn = e => v.edge && ((v.edge.a === e.a && v.edge.b === e.b) || (v.edge.a === e.b && v.edge.b === e.a));
        const takenOn = e => v.taken && v.taken.some(t => (t.a === e.a && t.b === e.b) || (t.a === e.b && t.b === e.a));
        const distRows = v.dist ? g.nodes.map(n => '<span class="gp-dist' + (v.dist[n.id] === Infinity ? ' inf' : '') + '"><b>' + n.label + '</b>' + (v.dist[n.id] === Infinity ? '∞' : v.dist[n.id]) + '</span>').join('') : '';
        host.innerHTML =
          '<div class="gp-controls">' +
            '<div class="gp-algos">' + ['bfs','dfs','dijkstra','kruskal'].map(a =>
              '<button class="btn sm' + (algo === a ? ' primary' : '') + '" data-algo="' + a + '">' + a.toUpperCase() + '</button>').join('') + '</div>' +
            '<div class="gp-play">' +
              '<button class="btn sm" data-gp="prev" aria-label="Previous step">' + Viz.ICON.prev + '</button>' +
              '<button class="btn sm primary" data-gp="play">' + (timer ? Viz.ICON.pause + 'Pause' : Viz.ICON.play + 'Play') + '</button>' +
              '<button class="btn sm" data-gp="next" aria-label="Next step">' + Viz.ICON.next + '</button>' +
              '<button class="btn sm" data-gp="reset" aria-label="Reset">' + Viz.ICON.reset + '</button>' +
            '</div>' +
            '<span class="gp-count">step ' + (steps.length ? at + 1 : 0) + ' / ' + steps.length + '</span>' +
          '</div>' +
          '<svg class="gp-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Graph you can drag">' +
            g.edges.map(e => {
              const a = g.nodes[e.a], b = g.nodes[e.b];
              const cls = 'gp-edge' + (edgeOn(e) ? ' on' : '') + (takenOn(e) ? ' taken' : '');
              return '<g class="' + cls + '"><line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>' +
                '<text x="' + ((a.x + b.x) / 2) + '" y="' + ((a.y + b.y) / 2 - 4) + '">' + e.w + '</text></g>';
            }).join('') +
            g.nodes.map(n => '<g class="gp-node ' + stateOf(n.id) + (n.id === start ? ' start' : '') + '" data-node="' + n.id + '">' +
              '<circle cx="' + n.x + '" cy="' + n.y + '" r="17"/><text x="' + n.x + '" y="' + (n.y + 5) + '">' + n.label + '</text></g>').join('') +
          '</svg>' +
          '<p class="gp-log">' + v.log + '</p>' +
          (distRows ? '<div class="gp-dists">' + distRows + '</div>' : '') +
          '<p class="gp-hint">drag a node to move it · click a node to make it the start</p>';

        host.querySelectorAll('[data-algo]').forEach(b => b.addEventListener('click', () => { algo = b.dataset.algo; run(); }));
        host.querySelectorAll('[data-gp]').forEach(b => b.addEventListener('click', () => {
          const k = b.dataset.gp;
          if (k === 'play') return toggle();
          stop();
          if (k === 'next') at = Math.min(steps.length - 1, at + 1);
          if (k === 'prev') at = Math.max(0, at - 1);
          if (k === 'reset') { at = 0; }
          paint();
        }));
        const svg = host.querySelector('.gp-svg');
        svg.querySelectorAll('[data-node]').forEach(el => {
          el.addEventListener('pointerdown', ev => {
            ev.preventDefault();
            drag = Number(el.dataset.node);
            el.setPointerCapture && el.setPointerCapture(ev.pointerId);
          });
          el.addEventListener('click', () => { if (!dragMoved) { start = Number(el.dataset.node); run(); } });
        });
        svg.addEventListener('pointermove', ev => {
          if (drag === null) return;
          dragMoved = true;
          const r = svg.getBoundingClientRect();
          const x = Math.max(20, Math.min(W - 20, ((ev.clientX - r.left) / r.width) * W));
          const y = Math.max(20, Math.min(H - 20, ((ev.clientY - r.top) / r.height) * H));
          g.nodes[drag].x = x; g.nodes[drag].y = y;
          paint();
        });
        svg.addEventListener('pointerup', () => { drag = null; setTimeout(() => { dragMoved = false; }, 50); });
        svg.addEventListener('pointercancel', () => { drag = null; });
      }

      let dragMoved = false;
      function run() {
        stop();
        steps = algo === 'bfs' ? bfs(g, start) : algo === 'dfs' ? dfs(g, start) : algo === 'dijkstra' ? dijkstra(g, start) : kruskal(g);
        at = 0;
        paint();
      }
      function toggle() {
        if (timer) return stop();
        timer = setInterval(() => {
          if (at >= steps.length - 1) { stop(); return; }
          at++; paint();
        }, 750);
        paint();
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }

      run();
    }

    return { mount, bfs, dfs, dijkstra, kruskal, seed };
  })();


  /* ============================================================
     RACE MODE
     Two sorts, identical data, the same clock. Both run their real
     frame lists; the counters are the ones the generators produced.
     ============================================================ */
  const Race = (function () {
    const ALGOS = [['bubble', 'Bubble'], ['selection', 'Selection'], ['insertion', 'Insertion'], ['merge', 'Merge'], ['quick', 'Quick']];

    function mount(host) {
      let left = 'bubble', right = 'quick';
      let data = [5, 2, 4, 1, 8, 3, 7, 6];
      let lf = [], rf = [], li = 0, ri = 0, timer = null, doneL = false, doneR = false, speed = 380;

      function framesFor(algo) { return Viz.framesFor({ type: 'bars', algo, input: data.slice() }); }

      function barsHTML(fr) {
        if (!fr) return '';
        const max = Math.max.apply(null, fr.arr.concat([1]));
        return fr.arr.map((v, i) => {
          const cls = (fr.hi && fr.hi[i]) ? fr.hi[i] : '';
          const h = Math.max(10, Math.round((v / max) * 96));
          return '<div class="rc-bar ' + cls + '" style="height:' + h + 'px"><span>' + v + '</span></div>';
        }).join('');
      }

      function panelHTML(side) {
        const algo = side === 'l' ? left : right;
        const fr = side === 'l' ? lf[li] : rf[ri];
        const idx = side === 'l' ? li : ri;
        const total = side === 'l' ? lf.length : rf.length;
        const st = (fr && fr.stats) || {};
        const done = side === 'l' ? doneL : doneR;
        return '<div class="rc-panel' + (done ? ' done' : '') + '">' +
          '<div class="rc-head"><b>' + (ALGOS.find(a => a[0] === algo) || [algo, algo])[1] + '</b>' +
          '<span>' + (done ? 'finished' : 'step ' + (idx + 1) + '/' + total) + '</span></div>' +
          '<div class="rc-bars">' + barsHTML(fr) + '</div>' +
          '<div class="rc-stats"><span>comparisons <b>' + (st.comparisons != null ? st.comparisons : 0) + '</b></span>' +
          '<span>swaps <b>' + (st.swaps != null ? st.swaps : 0) + '</b></span></div>' +
          '<div class="rc-cap">' + (fr ? fr.cap : '') + '</div>' +
        '</div>';
      }

      function verdict() {
        if (!doneL || !doneR) return '';
        const ls = lf[lf.length - 1].stats || {}, rs = rf[rf.length - 1].stats || {};
        const lc = (ls.comparisons || 0) + (ls.swaps || 0), rc = (rs.comparisons || 0) + (rs.swaps || 0);
        const winner = lc === rc ? 'a tie' : (lc < rc ? ALGOS.find(a => a[0] === left)[1] : ALGOS.find(a => a[0] === right)[1]);
        return '<div class="rc-verdict">' + (winner === 'a tie' ? 'Dead heat: both needed ' + lc + ' operations.' :
          '<b>' + winner + '</b> wins: ' + Math.min(lc, rc) + ' operations against ' + Math.max(lc, rc) + '.') + '</div>';
      }

      function paint() {
        host.innerHTML =
          '<div class="rc-controls">' +
            '<label class="rc-pick">left<select data-side="l">' + ALGOS.map(a => '<option value="' + a[0] + '"' + (a[0] === left ? ' selected' : '') + '>' + a[1] + '</option>').join('') + '</select></label>' +
            '<label class="rc-pick">right<select data-side="r">' + ALGOS.map(a => '<option value="' + a[0] + '"' + (a[0] === right ? ' selected' : '') + '>' + a[1] + '</option>').join('') + '</select></label>' +
            '<button class="btn sm primary" data-rc="play">' + (timer ? Viz.ICON.pause + 'Pause' : Viz.ICON.play + 'Race') + '</button>' +
            '<button class="btn sm" data-rc="reset">New data</button>' +
          '</div>' +
          '<div class="rc-grid">' + panelHTML('l') + panelHTML('r') + '</div>' +
          verdict() +
          '<p class="rc-hint">Same array, same clock, one step each per tick. The counters are the real ones from each algorithm, so the comparison is the algorithm and nothing else.</p>';

        host.querySelectorAll('[data-side]').forEach(sel => sel.addEventListener('change', e => {
          if (e.target.dataset.side === 'l') left = e.target.value; else right = e.target.value;
          reset(false);
        }));
        host.querySelectorAll('[data-rc]').forEach(btn => btn.addEventListener('click', () => {
          if (btn.dataset.rc === 'play') return toggle();
          reset(true);
        }));
      }

      function reset(shuffle) {
        stop();
        if (shuffle) data = Array.from({ length: 8 }, () => 1 + Math.floor(Math.random() * 9));
        lf = framesFor(left); rf = framesFor(right);
        li = 0; ri = 0; doneL = false; doneR = false;
        paint();
      }

      function tick() {
        if (li < lf.length - 1) li++; else doneL = true;
        if (ri < rf.length - 1) ri++; else doneR = true;
        paint();
        if (doneL && doneR) stop();
      }

      function toggle() {
        if (timer) return stop();
        if (doneL && doneR) reset(false);
        timer = setInterval(tick, speed);
        paint();
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }

      reset(false);
    }

    return { mount };
  })();


  /* ============================================================
     BIG-O BENCH
     The real sorts, run on random data at growing sizes, counting
     comparisons and swaps. The curves are fitted to the measurements,
     so the plot is what the code did, not what the textbook says.
     ============================================================ */
  const BigO = (function () {
    const SORTS = {
      bubble(a) { let c = 0, sw = 0; for (let i = 0; i < a.length - 1; i++) { let done = true; for (let j = 0; j < a.length - 1 - i; j++) { c++; if (a[j] > a[j + 1]) { const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; sw++; done = false; } } if (done) break; } return { comparisons: c, swaps: sw }; },
      selection(a) { let c = 0, sw = 0; for (let i = 0; i < a.length - 1; i++) { let m = i; for (let j = i + 1; j < a.length; j++) { c++; if (a[j] < a[m]) m = j; } if (m !== i) { const t = a[i]; a[i] = a[m]; a[m] = t; sw++; } } return { comparisons: c, swaps: sw }; },
      insertion(a) { let c = 0, sw = 0; for (let i = 1; i < a.length; i++) { const k = a[i]; let j = i - 1; while (j >= 0 && a[j] > k) { c++; a[j + 1] = a[j]; j--; sw++; } if (j >= 0) c++; a[j + 1] = k; } return { comparisons: c, swaps: sw }; },
      merge(a) {
        let c = 0, w = 0;
        const sort = (lo, hi) => {
          if (hi - lo < 1) return;
          const mid = (lo + hi) >> 1;
          sort(lo, mid); sort(mid + 1, hi);
          const out = []; let i = lo, j = mid + 1;
          while (i <= mid && j <= hi) { c++; if (a[i] <= a[j]) out.push(a[i++]); else out.push(a[j++]); }
          while (i <= mid) out.push(a[i++]);
          while (j <= hi) out.push(a[j++]);
          for (let k = 0; k < out.length; k++) { a[lo + k] = out[k]; w++; }
        };
        sort(0, a.length - 1);
        return { comparisons: c, swaps: 0, writes: w };
      },
      quick(a) {
        let c = 0, sw = 0;
        const sort = (lo, hi) => {
          if (lo >= hi) return;
          const pivot = a[hi]; let i = lo - 1;
          for (let j = lo; j < hi; j++) { c++; if (a[j] <= pivot) { i++; const t = a[i]; a[i] = a[j]; a[j] = t; sw++; } }
          const t = a[i + 1]; a[i + 1] = a[hi]; a[hi] = t; sw++;
          sort(lo, i); sort(i + 2, hi);
        };
        sort(0, a.length - 1);
        return { comparisons: c, swaps: sw };
      },
    };

    const SIZES = [16, 32, 64, 128, 256, 512, 1024];
    const randomArr = n => Array.from({ length: n }, () => Math.floor(Math.random() * 1000));

    function measure(algo, n, trials) {
      let best = Infinity, swaps = 0;
      for (let t = 0; t < (trials || 3); t++) {
        const r = SORTS[algo](randomArr(n));
        if (r.comparisons < best) { best = r.comparisons; swaps = r.swaps; }
      }
      return { comparisons: best, swaps };
    }

    function mount(host) {
      const state = { algo: 'bubble', points: [], n: 64, result: null };

      function run() {
        state.points = SIZES.map(n => ({ n, ops: measure(state.algo, n).comparisons }));
        state.result = measure(state.algo, state.n, 5);
        paint();
      }

      function chart() {
        const w = 420, h = 240, pad = 34;
        const xs = state.points.map(p => p.n);
        const ys = state.points.map(p => Math.max(1, p.ops));
        const maxN = Math.max.apply(null, xs), maxY = Math.max.apply(null, ys);
        const lx = n => pad + (Math.log(n) / Math.log(maxN)) * (w - pad * 2);
        const ly = v => h - pad - (Math.log(Math.max(1, v)) / Math.log(maxY)) * (h - pad * 2);
        const ref = (fn, colour, label) => {
          const pts = [];
          for (let i = 0; i <= 40; i++) {
            const n = 16 * Math.pow(maxN / 16, i / 40);
            pts.push([lx(n), ly(fn(n))]);
          }
          return { d: pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' '), colour, label };
        };
        // each reference curve is fitted to the largest measured point, so the
        // measured line and the curve it should track meet at the right edge
        const lastN = maxN, lastY = ys[ys.length - 1];
        const refs = [
          ref(n => n * (lastY / lastN), '#00d9ff', 'O(n)'),
          ref(n => n * Math.log2(n) * (lastY / (lastN * Math.log2(lastN))), '#ffd400', 'O(n log n)'),
          ref(n => n * n * (lastY / (lastN * lastN)), '#ff2d95', 'O(n²)'),
        ];
        const path = state.points.map((p, i) => (i ? 'L' : 'M') + lx(p.n).toFixed(1) + ' ' + ly(Math.max(1, p.ops)).toFixed(1)).join(' ');
        return '<svg class="bo-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="operations against input size">' +
          '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" class="bo-axis"/>' +
          '<line x1="' + pad + '" y1="' + pad + '" x2="' + pad + '" y2="' + (h - pad) + '" class="bo-axis"/>' +
          refs.map(r => '<path d="' + r.d + '" stroke="' + r.colour + '" class="bo-ref"/><text x="' + (w - pad - 2) + '" y="' + (ly(0) - 0) + '" class="bo-lab"/>').join('') +
          '<path d="' + path + '" class="bo-line"/>' +
          state.points.map(p => '<circle cx="' + lx(p.n) + '" cy="' + ly(Math.max(1, p.ops)) + '" r="4" class="bo-dot"/>').join('') +
          '<text x="' + pad + '" y="' + (h - 8) + '" class="bo-tick">n = 16</text>' +
          '<text x="' + (w - pad - 44) + '" y="' + (h - 8) + '" class="bo-tick">n = ' + maxN + '</text>' +
          '</svg>' +
          '<div class="bo-legend">' + refs.map(r => '<span><i style="background:' + r.colour + '"></i>' + r.label + '</span>').join('') + '<span><i class="bo-measured"></i>measured</span></div>';
      }

      function paint() {
        const rows = state.points.map(p => '<tr><td class="mono">' + p.n + '</td><td class="mono">' + p.ops + '</td></tr>').join('');
        host.innerHTML =
          '<div class="bo-controls">' +
            '<div class="bo-algos">' + Object.keys(SORTS).map(a => '<button class="btn sm' + (state.algo === a ? ' primary' : '') + '" data-bo="' + a + '">' + a + '</button>').join('') + '</div>' +
            '<label class="bo-slider">n <input type="range" min="16" max="2048" step="16" value="' + state.n + '" data-bo-n> <b>' + state.n + '</b></label>' +
          '</div>' +
          chart() +
          '<p class="bo-read">At n = ' + state.n + ', <b>' + state.algo + '</b> did <b>' + state.result.comparisons + '</b> comparisons and <b>' + state.result.swaps + '</b> swaps on random data (best of 5 runs).</p>' +
          '<div class="table-wrap"><table><thead><tr><th class="mono">n</th><th class="mono">comparisons</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
        host.querySelectorAll('[data-bo]').forEach(b => b.addEventListener('click', () => { state.algo = b.dataset.bo; run(); }));
        const sl = host.querySelector('[data-bo-n]');
        if (sl) sl.addEventListener('input', e => { state.n = Number(e.target.value); state.result = measure(state.algo, state.n, 5); paint(); });
      }

      run();
    }

    return { mount, measure, SORTS, SIZES };
  })();


  /* ============================================================
     HASH LAB
     A real chained hash table: keys land where the modulo says,
     collisions chain, the load factor climbs and the table rehashes
     to the next prime when it passes the threshold.
     ============================================================ */
  const Hash = (function () {
    const PRIMES = [7, 17, 37, 79, 163, 331];
    const MAX_LOAD = 0.75;

    function nextPrimeSize(size) {
      const i = PRIMES.indexOf(size);
      return i === -1 || i === PRIMES.length - 1 ? size : PRIMES[i + 1];
    }

    function mount(host) {
      const st = { size: 7, buckets: Array.from({ length: 7 }, () => []), keys: 0, log: [], probe: null };

      function insert(key) {
        const h = key % st.size;
        const chain = st.buckets[h];
        const collided = chain.length > 0;
        chain.push(key);
        st.keys++;
        st.log.unshift('hash(' + key + ') = ' + key + ' % ' + st.size + ' = ' + h + (collided ? '  ·  collision, chained behind ' + chain.length + ' existing key(s)' : ''));
        const load = st.keys / st.size;
        if (load > MAX_LOAD) {
          const old = st.size;
          const target = nextPrimeSize(old);
          if (target !== old) {
            const all = st.buckets.flat();
            st.size = target;
            st.buckets = Array.from({ length: target }, () => []);
            all.forEach(k => st.buckets[k % target].push(k));
            st.log.unshift('load factor ' + load.toFixed(2) + ' passed ' + MAX_LOAD + ': rehash from ' + old + ' to ' + target + ' buckets and reinserted all ' + all.length + ' keys');
          }
        }
        paint();
      }

      function lookup(key) {
        const h = key % st.size;
        const chain = st.buckets[h];
        const at = chain.indexOf(key);
        st.probe = { key, h, scans: at === -1 ? chain.length : at + 1, found: at !== -1 };
        st.log.unshift('lookup(' + key + '): bucket ' + h + ', scanned ' + st.probe.scans + ' key(s), ' + (st.probe.found ? 'found' : 'not there'));
        paint();
      }

      function paint() {
        const load = st.keys / st.size;
        const pct = Math.min(100, Math.round((load / MAX_LOAD) * 100));
        host.innerHTML =
          '<div class="hl-controls">' +
            '<input class="hl-input" type="text" inputmode="numeric" placeholder="key" data-hl-key aria-label="Key to insert">' +
            '<button class="btn sm primary" data-hl="insert">insert</button>' +
            '<button class="btn sm" data-hl="find">lookup</button>' +
            '<button class="btn sm" data-hl="random">+5 random</button>' +
            '<button class="btn sm" data-hl="clear">clear</button>' +
          '</div>' +
          '<div class="hl-gauge"><span>load factor</span><div class="hl-bar"><i style="width:' + pct + '%"></i></div><b>' + load.toFixed(2) + ' / ' + MAX_LOAD + '</b></div>' +
          '<div class="hl-buckets">' + st.buckets.map((b, i) => {
            const hit = st.probe && st.probe.h === i;
            return '<div class="hl-bucket' + (hit ? ' hit' : '') + '"><span class="hl-idx">' + i + '</span><div class="hl-chain">' +
              (b.length ? b.map((k, j) => '<span class="hl-kv' + (st.probe && st.probe.found && st.probe.key === k ? ' found' : '') + '">' + k + '</span>').join('<span class="hl-arrow">→</span>') : '<span class="hl-empty">empty</span>') +
              '</div></div>';
          }).join('') + '</div>' +
          '<div class="hl-log">' + st.log.slice(0, 5).map(l => '<div>' + l + '</div>').join('') + '</div>';
        host.querySelectorAll('[data-hl]').forEach(b => b.addEventListener('click', () => {
          const k = b.dataset.hl;
          const input = host.querySelector('[data-hl-key]');
          if (k === 'insert' || k === 'find') {
            const raw = (input.value || '').trim();
            if (!/^\d+$/.test(raw)) { st.log.unshift('"' + raw + '" is not a whole number, so nothing happened'); paint(); return; }
            input.value = '';
            if (k === 'insert') insert(Number(raw)); else lookup(Number(raw));
          } else if (k === 'random') {
            for (let i = 0; i < 5; i++) insert(1 + Math.floor(Math.random() * 200));
          } else {
            st.size = 7; st.buckets = Array.from({ length: 7 }, () => []); st.keys = 0; st.log = ['table reset to 7 buckets']; st.probe = null; paint();
          }
        }));
      }

      paint();
    }

    return { mount, nextPrimeSize };
  })();


  /* ============================================================
     BREAK IT ON PURPOSE
     The same sort on the input that ruins it: sorted, reversed,
     all-equal, sawtooth. The counters come from the real code.
     ============================================================ */
  const Break = (function () {
    const PATTERNS = {
      random: { label: 'random', make: n => Array.from({ length: n }, () => Math.floor(Math.random() * 1000)) },
      sorted: { label: 'already sorted', make: n => Array.from({ length: n }, (_, i) => i) },
      reversed: { label: 'reversed', make: n => Array.from({ length: n }, (_, i) => n - i) },
      equal: { label: 'all equal', make: n => Array.from({ length: n }, () => 7) },
      sawtooth: { label: 'sawtooth', make: n => Array.from({ length: n }, (_, i) => i % 16) },
    };
    const SIZES = [64, 128, 256, 512];

    function mount(host) {
      let algo = 'quick';
      const SORTS = Labs.BigO.SORTS;

      function run() {
        const rows = Object.keys(PATTERNS).map(k => {
          const counts = SIZES.map(n => SORTS[algo](PATTERNS[k].make(n)).comparisons);
          return { k, label: PATTERNS[k].label, counts };
        });
        const worst = rows.reduce((w, r) => (r.counts[r.counts.length - 1] > w.counts[w.counts.length - 1] ? r : w), rows[0]);
        const rand = rows.find(r => r.k === 'random');
        const ratio = rand.counts[rand.counts.length - 1] ? (worst.counts[worst.counts.length - 1] / rand.counts[rand.counts.length - 1]) : 0;
        host.innerHTML =
          '<div class="bk-controls"><div class="bo-algos">' + ['quick', 'insertion', 'bubble', 'merge'].map(a =>
            '<button class="btn sm' + (algo === a ? ' primary' : '') + '" data-bk="' + a + '">' + a + '</button>').join('') + '</div></div>' +
          '<div class="table-wrap"><table><thead><tr><th>input</th>' + SIZES.map(n => '<th class="mono">n=' + n + '</th>').join('') + '</tr></thead><tbody>' +
            rows.map(r => '<tr class="' + (r.k === worst.k ? 'bk-worst' : '') + '"><td>' + r.label + '</td>' + r.counts.map(c => '<td class="mono">' + c + '</td>').join('') + '</tr>').join('') +
          '</tbody></table></div>' +
          '<p class="bk-read">' + algo + ' on <b>' + worst.label + '</b> data at n=' + SIZES[SIZES.length - 1] + ' did <b>' + worst.counts[worst.counts.length - 1] +
            '</b> comparisons, ' + (ratio ? ratio.toFixed(1) + ' times' : 'the same as') + ' the random case. ' +
            (algo === 'quick' ? 'That is the worst case: a pivot that splits nothing off, so every partition is one element shorter than the last.' :
             algo === 'insertion' ? 'Insertion sort is the opposite: sorted data is its best case, one comparison per element, and reversed data is its worst.' :
             algo === 'bubble' ? 'Bubble sort with the early exit sorts sorted data in one pass, and reversed data in the full n squared.' :
             'Merge sort does not care: it splits by position, so every input costs the same.') + '</p>';
        host.querySelectorAll('[data-bk]').forEach(b => b.addEventListener('click', () => { algo = b.dataset.bk; run(); }));
      }
      run();
    }
    return { mount, PATTERNS };
  })();


  /* ============================================================
     RECURSION CALL STACK
     Every call is a real frame: pushed on entry, popped on return.
     The stack you see is the stack the recursion built.
     ============================================================ */
  const Recursion = (function () {
    function fibSteps(n) {
      const steps = [], stack = [];
      let calls = 0;
      const fib = k => {
        calls++;
        stack.push({ fn: 'fib(' + k + ')', args: 'n = ' + k, locals: '' });
        steps.push({ stack: stack.map(f => Object.assign({}, f)), log: 'call fib(' + k + '), stack depth ' + stack.length, ret: null });
        let v;
        if (k < 2) v = k;
        else v = fib(k - 1) + fib(k - 2);
        const f = stack.pop();
        f.locals = 'returns ' + v;
        steps.push({ stack: stack.map(x => Object.assign({}, x)), log: 'return ' + v + ' from fib(' + k + '), stack depth ' + stack.length, ret: v });
        return v;
      };
      const value = fib(n);
      steps.push({ stack: [], log: 'done: fib(' + n + ') = ' + value + ' after ' + calls + ' calls', ret: value });
      return steps;
    }

    function mergeSteps(input) {
      const steps = [], stack = [], a = input.slice();
      const sort = (lo, hi) => {
        stack.push({ fn: 'mergeSort', args: 'lo=' + lo + ', hi=' + hi, locals: 'size ' + (hi - lo + 1) });
        steps.push({ stack: stack.map(f => Object.assign({}, f)), log: 'call mergeSort(' + lo + ', ' + hi + ')', ret: null });
        if (hi - lo >= 1) {
          const mid = (lo + hi) >> 1;
          sort(lo, mid);
          sort(mid + 1, hi);
          const out = [];
          let i = lo, j = mid + 1;
          while (i <= mid && j <= hi) out.push(a[i] <= a[j] ? a[i++] : a[j++]);
          while (i <= mid) out.push(a[i++]);
          while (j <= hi) out.push(a[j++]);
          for (let k = 0; k < out.length; k++) a[lo + k] = out[k];
          stack[stack.length - 1].locals = 'merged → [' + a.slice(lo, hi + 1).join(', ') + ']';
          steps.push({ stack: stack.map(f => Object.assign({}, f)), log: 'merge [' + a.slice(lo, hi + 1).join(', ') + '] at depth ' + stack.length, ret: null });
        }
        stack.pop();
        steps.push({ stack: stack.map(f => Object.assign({}, f)), log: 'return from mergeSort(' + lo + ', ' + hi + ')', ret: null });
      };
      sort(0, a.length - 1);
      steps.push({ stack: [], log: 'sorted: [' + a.join(', ') + ']', ret: a.slice() });
      return steps;
    }

    function mount(host) {
      let kind = 'fib', steps = fibSteps(5), at = 0, timer = null;
      const view = () => steps[Math.min(at, steps.length - 1)];

      function paint() {
        const v = view();
        host.innerHTML =
          '<div class="rc-controls">' +
            '<div class="bo-algos">' +
              '<button class="btn sm' + (kind === 'fib' ? ' primary' : '') + '" data-rec="fib">fib(5)</button>' +
              '<button class="btn sm' + (kind === 'merge' ? ' primary' : '') + '" data-rec="merge">mergeSort</button>' +
            '</div>' +
            '<div class="gp-play">' +
              '<button class="btn sm" data-rs="prev" aria-label="Previous step">' + Viz.ICON.prev + '</button>' +
              '<button class="btn sm primary" data-rs="play">' + (timer ? Viz.ICON.pause + 'Pause' : Viz.ICON.play + 'Play') + '</button>' +
              '<button class="btn sm" data-rs="next" aria-label="Next step">' + Viz.ICON.next + '</button>' +
            '</div>' +
            '<span class="gp-count">step ' + (at + 1) + ' / ' + steps.length + '</span>' +
          '</div>' +
          '<div class="rs-stack">' + (v.stack.length ? v.stack.slice().reverse().map((f, i) =>
            '<div class="rs-frame' + (i === 0 ? ' top' : '') + '"><b>' + f.fn + '</b><span>' + f.args + '</span>' + (f.locals ? '<em>' + f.locals + '</em>' : '') + '</div>').join('') :
            '<div class="rs-empty">stack empty</div>') + '</div>' +
          '<p class="gp-log">' + v.log + '</p>' +
          '<p class="gp-hint">the frame on top is the call running now · depth ' + v.stack.length + '</p>';

        host.querySelectorAll('[data-rec]').forEach(b => b.addEventListener('click', () => {
          kind = b.dataset.rec;
          steps = kind === 'fib' ? fibSteps(5) : mergeSteps([5, 2, 4, 1, 8, 3]);
          at = 0; stop(); paint();
        }));
        host.querySelectorAll('[data-rs]').forEach(b => b.addEventListener('click', () => {
          const k = b.dataset.rs;
          if (k === 'play') return toggle();
          stop();
          if (k === 'next') at = Math.min(steps.length - 1, at + 1);
          if (k === 'prev') at = Math.max(0, at - 1);
          paint();
        }));
      }

      function toggle() {
        if (timer) return stop();
        timer = setInterval(() => { if (at >= steps.length - 1) { stop(); return; } at++; paint(); }, 620);
        paint();
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }

      paint();
    }

    return { mount, fibSteps, mergeSteps };
  })();


  /* ============================================================
     SELF-BALANCING TREES
     A real AVL tree: heights, balance factors and the four
     rotations, applied by the same code that decides them.
     ============================================================ */
  const AVL = (function () {
    const h = n => (n ? n.h : 0);
    const upd = n => { if (!n) return n; n.h = 1 + Math.max(h(n.l), h(n.r)); n.bf = h(n.l) - h(n.r); return n; };

    function rotR(y) { const x = y.l; y.l = x.r; x.r = y; upd(y); upd(x); return x; }
    function rotL(x) { const y = x.r; x.r = y.l; y.l = x; upd(x); upd(y); return y; }

    function insert(node, v, steps, note) {
      if (!node) {
        steps.push({ log: 'insert ' + v + ' as a new leaf' + (note ? ' · ' + note : ''), act: v });
        return { v, l: null, r: null, h: 1, bf: 0 };
      }
      if (v < node.v) node.l = insert(node.l, v, steps, note);
      else if (v > node.v) node.r = insert(node.r, v, steps, note);
      else return node;
      upd(node);
      if (node.bf > 1) {
        if (v < node.l.v) { steps.push({ log: 'node ' + node.v + ' is left-heavy (' + node.bf + '): right rotation at ' + node.v, act: node.v, rot: 'R' }); return rotR(node); }
        steps.push({ log: 'node ' + node.v + ' is left-heavy and the value went right: left rotation at ' + node.l.v + ', then right at ' + node.v, act: node.v, rot: 'LR' });
        node.l = rotL(node.l); return rotR(node);
      }
      if (node.bf < -1) {
        if (v > node.r.v) { steps.push({ log: 'node ' + node.v + ' is right-heavy (' + node.bf + '): left rotation at ' + node.v, act: node.v, rot: 'L' }); return rotL(node); }
        steps.push({ log: 'node ' + node.v + ' is right-heavy and the value went left: right rotation at ' + node.r.v + ', then left at ' + node.v, act: node.v, rot: 'RL' });
        node.r = rotR(node.r); return rotL(node);
      }
      steps.push({ log: 'insert ' + v + ': node ' + node.v + ' has balance factor ' + node.bf, act: node.v });
      return node;
    }

    function layout(root) {
      const out = [];
      let rank = 0;
      const walk = (n, d) => { if (!n) return; walk(n.l, d + 1); out.push({ v: n.v, d, x: rank++, bf: n.bf }); walk(n.r, d + 1); };
      walk(root, 0);
      const total = Math.max(out.length, 1);
      out.forEach(o => { o.px = (o.x + 0.5) * (400 / total); o.py = o.d * 62 + 26; });
      const byV = {};
      out.forEach(o => { byV[o.v] = o; });
      const edges = [];
      const walk2 = n => {
        if (!n) return;
        [n.l, n.r].forEach(c => {
          if (!c) return;
          const a = byV[n.v], b = byV[c.v];
          if (a && b) edges.push({ x1: a.px, y1: a.py, x2: b.px, y2: b.py });
          walk2(c);
        });
      };
      walk2(root);
      return { nodes: out, edges, h: (out.reduce((m, o) => Math.max(m, o.d), 0) + 1) * 62 + 10 };
    }

    function mount(host) {
      let seq = [10, 20, 30, 40, 50, 25];
      let steps = [], at = 0;

      function build(values) {
        steps = [];
        let root = null;
        values.forEach(v => { root = insert(root, v, steps, null); });
        steps.push({ log: 'final tree: height ' + (root ? root.h : 0) + ' for ' + values.length + ' keys, balance factor at the root ' + (root ? root.bf : 0), root: root });
        // attach a tree snapshot to every step by replaying
        let r2 = null;
        const snaps = [];
        values.forEach(v => { r2 = insert(r2, v, [], null); snaps.push(r2); });
        steps.forEach((st, i) => { st.tree = layout(i < snaps.length ? snaps[i] : r2); });
        return steps;
      }

      function paint() {
        const st = steps[Math.min(at, steps.length - 1)];
        const t = st.tree;
        host.innerHTML =
          '<div class="rc-controls">' +
            '<div class="gp-play">' +
              '<button class="btn sm" data-avl="prev" aria-label="Previous step">' + Viz.ICON.prev + '</button>' +
              '<button class="btn sm primary" data-avl="play">' + Viz.ICON.play + 'Play</button>' +
              '<button class="btn sm" data-avl="next" aria-label="Next step">' + Viz.ICON.next + '</button>' +
            '</div>' +
            '<button class="btn sm" data-avl="again">Replay</button>' +
            '<span class="gp-count">step ' + (at + 1) + ' / ' + steps.length + '</span>' +
          '</div>' +
          '<svg class="gp-svg" viewBox="0 0 400 ' + Math.max(120, t.h) + '" role="img" aria-label="AVL tree">' +
            t.edges.map(e => '<line x1="' + e.x1 + '" y1="' + e.y1 + '" x2="' + e.x2 + '" y2="' + e.y2 + '" class="avl-edge"/>').join('') +
            t.nodes.map(n => '<g class="gp-node' + (n.v === st.act ? ' cur' : '') + '"><circle cx="' + n.px + '" cy="' + n.py + '" r="16"/>' +
              '<text x="' + n.px + '" y="' + (n.py + 4) + '">' + n.v + '</text>' +
              '<text x="' + (n.px + 20) + '" y="' + (n.py - 12) + '" class="avl-bf">' + (n.bf > 0 ? '+' : '') + n.bf + '</text></g>').join('') +
          '</svg>' +
          '<p class="gp-log">' + st.log + '</p>' +
          '<p class="gp-hint">the small number beside each node is its balance factor: left height minus right height, kept in −1..1</p>';

        host.querySelectorAll('[data-avl]').forEach(b => b.addEventListener('click', () => {
          const k = b.dataset.avl;
          if (k === 'next') at = Math.min(steps.length - 1, at + 1);
          if (k === 'prev') at = Math.max(0, at - 1);
          if (k === 'again') at = 0;
          if (k === 'play') { at = 0; play(); return; }
          paint();
        }));
      }

      let timer = null;
      function play() {
        if (timer) clearInterval(timer);
        paint();
        timer = setInterval(() => { if (at >= steps.length - 1) { clearInterval(timer); timer = null; return; } at++; paint(); }, 700);
      }

      steps = build(seq);
      paint();
    }

    return { mount, insert, layout };
  })();


  /* ============================================================
     EXAM DRILL
     A question bank with Leitner boxes in localStorage: a question
     you get right moves up a box and comes back later, one you miss
     drops to box 1 and comes back now. The wrong list is kept.
     ============================================================ */
  const Exam = (function () {
    const KEY = 'datalab-exam-v1';
    const BANK = [
      { id: 'q1', topic: 'Arrays', q: 'Why is arr[i] O(1) while inserting at position i is O(n)?', options: ['Access is one multiply and one add; insertion has to shift every element after the gap', 'Access is cached by the CPU and insertion is not', 'Insertion needs a lock on the array', 'Access uses a hash function'], a: 0, why: 'The address of element i is base + i × sizeof(element), so access needs no search. Inserting leaves a gap that every later element has to move into.' },
      { id: 'q2', topic: 'Big-O', q: 'An algorithm does 4n² + 100n + 50 operations. What is its complexity?', options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(n³)'], a: 2, why: 'The fastest growing term wins and constants drop, so 4n² dominates: O(n²).' },
      { id: 'q3', topic: 'Big-O', q: 'What does O(1) space mean for a sort?', options: ['It uses one variable', 'Extra memory does not grow with n', 'It runs in one second', 'It never allocates memory at all'], a: 1, why: 'O(1) space means the extra memory is constant with respect to n, not that it allocates nothing.' },
      { id: 'q4', topic: 'Searching', q: 'What must be true before binary search can be used?', options: ['The array is sorted', 'The array has no duplicates', 'The array is a linked list', 'The array length is a power of two'], a: 0, why: 'Binary search discards half the range each step, which only works if order tells you which half can contain the key.' },
      { id: 'q5', topic: 'Searching', q: 'How many comparisons does binary search need in the worst case for n = 1024?', options: ['10', '32', '512', '1024'], a: 0, why: 'It halves each time: log2(1024) = 10 comparisons, plus one for the final check depending on the loop form.' },
      { id: 'q6', topic: 'Sorting', q: 'Which sort is stable?', options: ['Selection sort', 'Quick sort with Lomuto partition', 'Insertion sort', 'Heap sort'], a: 2, why: 'Insertion sort only moves an element past elements that are strictly bigger, so equal keys keep their order.' },
      { id: 'q7', topic: 'Sorting', q: 'What is the worst case of quick sort with the last element as pivot?', options: ['O(n log n)', 'O(n²)', 'O(n)', 'O(log n)'], a: 1, why: 'On sorted or reversed input the pivot is always the smallest or largest, so the partitions are 0 and n−1: O(n²).' },
      { id: 'q8', topic: 'Sorting', q: 'Merge sort uses extra memory. How much?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 2, why: 'The merge step needs a temporary buffer the size of the merged range, so O(n) extra space overall.' },
      { id: 'q9', topic: 'Sorting', q: 'Which sort is best on data that is already nearly sorted?', options: ['Bubble sort without the early exit', 'Insertion sort', 'Selection sort', 'Quick sort with median-of-three'], a: 1, why: 'Insertion sort moves each element past only the bigger ones, so nearly sorted data is close to one comparison per element: O(n).' },
      { id: 'q10', topic: 'Linked lists', q: 'Why is inserting at the head of a linked list O(1)?', options: ['Because the list is sorted', 'Two pointer writes, no shifting', 'Because the head is cached', 'Because the list is small'], a: 1, why: 'Point the new node at the old head and move head: two writes, independent of length.' },
      { id: 'q11', topic: 'Linked lists', q: 'What does a doubly linked list give you that a singly linked one does not?', options: ['O(1) insert at head', 'O(1) delete when you hold the node', 'Less memory per node', 'Faster traversal forward'], a: 1, why: 'With prev you can rewire the predecessor without walking to find it, so deleting a node you already hold is O(1).' },
      { id: 'q12', topic: 'Stack', q: 'Which problem is a stack the natural fit for?', options: ['Printing a queue in order', 'Checking balanced brackets', 'Round robin scheduling', 'Breadth first search'], a: 1, why: 'Brackets close in the reverse order they opened, which is exactly last in first out.' },
      { id: 'q13', topic: 'Queue', q: 'Why does a circular queue wrap head and tail with % capacity?', options: ['To sort the elements', 'To reuse the slots freed at the front', 'To make the queue thread safe', 'To avoid using an array'], a: 1, why: 'Without wrapping, tail hits the end and the queue reports full while the front half is empty. The modulo reuses those slots.' },
      { id: 'q14', topic: 'Hashing', q: 'What is the average lookup cost in a hash table with chaining?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], a: 0, why: 'Average O(1) while the load factor is controlled; it degrades to O(n) if every key lands in one chain.' },
      { id: 'q15', topic: 'Hashing', q: 'What happens when the load factor gets too high?', options: ['Lookups get slower because chains get longer', 'The keys are deleted', 'The hash function changes automatically', 'Nothing, it is only a warning'], a: 0, why: 'More keys per bucket means longer chains and more comparisons per lookup, which is why tables rehash.' },
      { id: 'q16', topic: 'Trees', q: 'What is the in-order traversal of a binary search tree?', options: ['The keys in sorted order', 'The keys by depth', 'The keys in insertion order', 'The keys in reverse sorted order'], a: 0, why: 'Left, node, right visits every key in ascending order, which is the property that makes a BST searchable.' },
      { id: 'q17', topic: 'Trees', q: 'What is the worst-case height of a plain binary search tree with n nodes?', options: ['log n', 'n', 'n log n', '1'], a: 1, why: 'Insert sorted keys and every node has one child: the tree is a linked list and the height is n.' },
      { id: 'q18', topic: 'Trees', q: 'Which traversal do you need to free a tree safely?', options: ['In-order', 'Pre-order', 'Post-order', 'Level-order'], a: 2, why: 'Post-order frees both children before the parent, so you never touch freed memory.' },
      { id: 'q19', topic: 'Graphs', q: 'BFS uses which structure?', options: ['A stack', 'A queue', 'A priority queue', 'A hash table'], a: 1, why: 'A queue gives first in first out, so nodes are visited in order of distance from the start.' },
      { id: 'q20', topic: 'Graphs', q: 'What does Dijkstra need that BFS does not?', options: ['A sorted graph', 'Edge weights and a priority queue', 'A stack', 'A hash table'], a: 1, why: 'Dijkstra always settles the cheapest unsettled node, which needs weights and a priority queue; BFS only counts edges.' },
      { id: 'q21', topic: 'Graphs', q: 'Why does Kruskal need union-find?', options: ['To sort the edges', 'To detect whether two ends are already connected', 'To compute distances', 'To store the adjacency list'], a: 1, why: 'An edge is skipped when its ends are already in the same component, and union-find answers that in near constant time.' },
      { id: 'q22', topic: 'Pointers', q: 'What is a dangling pointer?', options: ['A pointer that points at freed memory', 'A pointer set to nullptr', 'A pointer to a local variable', 'A pointer with no type'], a: 0, why: 'The block was freed but the pointer still holds the old address, so using it is undefined behaviour even though the number looks valid.' },
      { id: 'q23', topic: 'Memory', q: 'Why does a struct with an int, a double and a char take more than 13 bytes?', options: ['The compiler adds padding to keep each field aligned', 'The struct stores type names', 'Pointers are stored with it', 'It does not, it is exactly 13'], a: 0, why: 'Each field must start on an address that is a multiple of its alignment, so gaps appear, and the total is rounded up to the struct alignment.' },
      { id: 'q24', topic: 'Memory', q: 'On a little endian machine, the int 0x0000002A is stored as', options: ['2A 00 00 00', '00 00 00 2A', '2A 00 2A 00', 'AA 00 00 00'], a: 0, why: 'Little endian stores the least significant byte first, so 2A leads.' },
    ];

    function load() {
      try { return JSON.parse(localStorage.getItem(KEY)) || { boxes: {}, wrong: [], seen: 0, right: 0 }; }
      catch (e) { return { boxes: {}, wrong: [], seen: 0, right: 0 }; }
    }
    function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

    function mount(host) {
      const st = load();
      let idx = 0, answered = null, order = BANK.map((_, i) => i);

      function pick() {
        // box 1 first, then 2, then 3: the Leitner order
        const boxOf = i => st.boxes[BANK[i].id] || 1;
        order = BANK.map((_, i) => i).sort((a, b) => boxOf(a) - boxOf(b));
        idx = 0;
        answered = null;
      }

      function paint() {
        const q = BANK[order[idx]];
        const box = st.boxes[q.id] || 1;
        const due = Object.keys(st.boxes).filter(k => st.boxes[k] === 1).length;
        host.innerHTML =
          '<div class="ex-top"><span class="ex-count">question ' + (idx + 1) + ' of ' + BANK.length + '</span>' +
            '<span class="ex-stats">seen ' + st.seen + ' · right ' + st.right + ' · box 1 ' + due + ' · wrong list ' + st.wrong.length + '</span></div>' +
          '<div class="ex-q"><span class="ex-topic">' + q.topic + '</span><h3>' + q.q + '</h3></div>' +
          '<div class="ex-options">' + q.options.map((o, i) =>
            '<button class="ex-opt' + (answered !== null ? (i === q.a ? ' right' : (i === answered ? ' wrong' : '')) : '') + '" data-opt="' + i + '">' + o + '</button>').join('') + '</div>' +
          (answered !== null ? '<div class="ex-why"><b>' + (answered === q.a ? 'Correct.' : 'Not quite.') + '</b> ' + q.why + '</div>' +
            '<button class="btn sm primary" data-ex="next">Next question</button>' : '') +
          '<p class="gp-hint">box ' + box + ' of 3 · get it right and it moves up a box and comes back later, miss it and it drops to box 1</p>';

        host.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => {
          if (answered !== null) return;
          answered = Number(b.dataset.opt);
          st.seen++;
          if (answered === q.a) {
            st.right++;
            st.boxes[q.id] = Math.min(3, (st.boxes[q.id] || 1) + 1);
            st.wrong = st.wrong.filter(x => x !== q.id);
          } else {
            st.boxes[q.id] = 1;
            if (st.wrong.indexOf(q.id) === -1) st.wrong.push(q.id);
          }
          save(st);
          paint();
        }));
        const next = host.querySelector('[data-ex="next"]');
        if (next) next.addEventListener('click', () => {
          idx++;
          if (idx >= BANK.length) { pick(); }
          answered = null;
          paint();
        });
      }

      pick();
      paint();
    }

    return { mount, BANK };
  })();


  /* ============================================================
     AUTOGRADER
     JavaScript only, and it says so. Your function runs in a worker
     so a broken loop cannot freeze the page, with a time limit, then
     the output is checked against the input: same values, sorted.
     A worker is a hang guard, not a security sandbox.
     ============================================================ */
  const Grade = (function () {
    const CASES = [
      { name: 'random', input: [5, 2, 9, 1, 7, 3] },
      { name: 'already sorted', input: [1, 2, 3, 4, 5] },
      { name: 'reversed', input: [9, 7, 5, 3, 1] },
      { name: 'duplicates', input: [4, 4, 2, 2, 9, 4] },
      { name: 'one element', input: [7] },
      { name: 'empty', input: [] },
      { name: 'negative numbers', input: [3, -1, -7, 0, 12, -7] },
      { name: 'two elements out of order', input: [2, 1] },
    ];
    const WORKER_SRC = `
      self.onmessage = function (e) {
        try {
          var fn = new Function('return (' + e.data.code + ')')();
          if (typeof fn !== 'function') { self.postMessage({ error: 'that code does not evaluate to a function' }); return; }
          var out = fn(e.data.input.slice());
          self.postMessage({ ok: true, out: out });
        } catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
      };`;

    const sameMultiset = (a, b) => {
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
      const x = a.slice().sort((p, q) => p - q), y = b.slice().sort((p, q) => p - q);
      return x.every((v, i) => v === y[i]);
    };
    const sorted = a => a.every((v, i) => i === 0 || a[i - 1] <= v);

    function mount(host) {
      const starter = 'function sort(a) {\n  // return a sorted copy of a\n  return a.slice().sort(function (x, y) { return x - y; });\n}';
      let code = starter, results = null, running = false;

      async function runOne(input) {
        return new Promise(resolve => {
          const blob = new Blob([WORKER_SRC], { type: 'text/javascript' });
          const url = URL.createObjectURL(blob);
          const w = new Worker(url);
          let done = false;
          const finish = r => { if (done) return; done = true; w.terminate(); URL.revokeObjectURL(url); resolve(r); };
          const timer = setTimeout(() => finish({ error: 'timed out after 2 seconds (a loop that never ends?)' }), 2000);
          w.onmessage = e => { clearTimeout(timer); finish(e.data); };
          w.onerror = e => { clearTimeout(timer); finish({ error: 'error in the worker: ' + (e.message || 'unknown') }); };
          w.postMessage({ code, input });
        });
      }

      async function run() {
        if (running) return;
        running = true;
        results = [];
        let aborted = false;
        for (const c of CASES) {
          if (aborted) { results.push({ name: c.name, pass: false, note: 'skipped: the run before it did not finish' }); continue; }
          const r = await runOne(c.input);
          if (r.error) {
            results.push({ name: c.name, pass: false, note: r.error });
            if (/timed out/.test(r.error)) aborted = true;
            continue;
          }
          const out = r.out;
          const ok = sameMultiset(out, c.input) && sorted(out);
          results.push({ name: c.name, pass: ok, note: ok ? '[' + out.join(', ') + ']' : (Array.isArray(out) ? '[' + out.join(', ') + '] is not a sorted copy of the input' : 'did not return an array') });
        }
        running = false;
        paint();
      }

      function paint() {
        const passed = results ? results.filter(r => r.pass).length : 0;
        host.innerHTML =
          '<label class="gd-label" for="gd-code">your function, in JavaScript</label>' +
          '<textarea id="gd-code" class="gd-code" spellcheck="false" data-gd-code></textarea>' +
          '<div class="gd-controls">' +
            '<button class="btn sm primary" data-gd="run">Run the tests</button>' +
            '<button class="btn sm" data-gd="reset">Reset the starter</button>' +
            (results ? '<span class="gd-summary' + (passed === results.length ? ' all' : '') + '">' + passed + ' / ' + results.length + ' passed</span>' : '') +
          '</div>' +
          (results ? '<ul class="gd-results">' + results.map(r => '<li class="' + (r.pass ? 'pass' : 'fail') + '"><b>' + r.name + '</b><span>' + r.note + '</span></li>').join('') + '</ul>' : '') +
          '<p class="gp-hint">your code runs in a worker with a 2 second limit, so a broken loop cannot freeze the page. That is a hang guard, not a security sandbox: only run your own code here. This grades JavaScript, because a static page has no C++ compiler and pretending otherwise would be a lie.</p>';

        const ta = host.querySelector('[data-gd-code]');
        ta.value = code;
        ta.addEventListener('input', e => { code = e.target.value; });
        host.querySelectorAll('[data-gd]').forEach(b => b.addEventListener('click', () => {
          if (b.dataset.gd === 'run') run();
          else { code = starter; results = null; paint(); }
        }));
      }

      paint();
    }

    return { mount, CASES, sameMultiset, sorted };
  })();

  return { Memory, Graph, Race, BigO, Hash, Break, Recursion, AVL, Exam, Grade, align, hex };
})();
