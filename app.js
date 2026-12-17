/* ============================================================
   sorting shit · app shell
   Router, navigation, rendering. Views are built from data.js.
   ============================================================ */

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const THEME_KEY = 'datalab-theme';
const DONE_KEY = 'datalab-done';

function getDone() {
  try { return JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); } catch (e) { return []; }
}
function setDone(ids) {
  try { localStorage.setItem(DONE_KEY, JSON.stringify(ids)); } catch (e) {}
}
function isDone(id) { return getDone().indexOf(id) !== -1; }
function toggleDone(id) {
  const ids = getDone();
  const at = ids.indexOf(id);
  if (at === -1) ids.push(id); else ids.splice(at, 1);
  setDone(ids);
  return at === -1;
}
const LAST_KEY = 'datalab-last';

const ICON = {
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 17H3z"/><path d="M12 9v5M12 17h.01"/></svg>',
  tip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3 11v2h6v-2a6 6 0 0 0-3-11z"/></svg>',
  soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h3l5 4V5L7 9H4z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>',
};

/* ---------- theme ---------- */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const btn = $('#themeBtn');
  if (btn) btn.innerHTML = t === 'light' ? ICON.moon : ICON.sun;
  try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
}
function initTheme() {
  let t = 'dark';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    t = saved || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  } catch (e) {}
  applyTheme(t);
}

/* ---------- code highlight (C++ subset) ---------- */
const KEYWORDS = ['int', 'void', 'bool', 'char', 'double', 'float', 'return', 'if', 'else', 'for', 'while', 'do', 'break', 'continue', 'class', 'struct', 'public', 'private', 'const', 'static', 'new', 'delete', 'nullptr', 'true', 'false', 'throw', 'try', 'catch', 'auto', 'using', 'namespace', 'template', 'typename'];
const TYPES = ['std', 'vector', 'string', 'cout', 'cin', 'endl', 'Node', 'DNode', 'Entry', 'TreeNode', 'ArrayStack', 'CircularQueue', 'swap', 'size_t'];

function esc(s) { return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

const PY_KEYWORDS = ['def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'None', 'True', 'False', 'import', 'from', 'with', 'as', 'break', 'continue', 'pass', 'len', 'range', 'self', 'print', 'lambda', 'yield', 'global'];
const PY_TYPES = ['list', 'dict', 'set', 'int', 'str', 'float', 'bool', 'tuple'];

function highlight(src, lang) {
  // One pass over the escaped source. Every earlier version ran several
  // .replace() passes in a row, so the <span class="n"> a pass had just
  // inserted was scanned by the next pass: the word "class" inside the tag
  // matched the keyword list and the tag was torn apart, which is why the
  // code blocks printed class="n">0 instead of the number.
  const KW = lang === 'py' ? PY_KEYWORDS : (lang === 'pseudo'
    ? ['if', 'else', 'for', 'while', 'return', 'end', 'repeat', 'until', 'each', 'in', 'do', 'then', 'and', 'or', 'not']
    : KEYWORDS);
  const TY = lang === 'py' ? PY_TYPES : (lang === 'pseudo' ? [] : TYPES);
  const parts = [
    lang === 'py' ? '(#[^\n]*)' : '(\\/\\/[^\n]*)',
    '("[^"\n]*"|\'[^\'\n]*\')',
    '\\b\\d+\\b',
  ];
  if (TY.length) parts.push('\\b(?:' + TY.join('|') + ')\\b');
  parts.push('\\b(?:' + KW.join('|') + ')\\b');
  const re = new RegExp(parts.join('|'), 'g');
  return esc(src).replace(re, m => {
    let cls = 'k';
    if (lang === 'py' ? m[0] === '#' : m.slice(0, 2) === '//') cls = 'c';
    else if (m[0] === '"' || m[0] === "'") cls = 's';
    else if (/^\d/.test(m)) cls = 'n';
    else if (TY.indexOf(m) !== -1) cls = 't';
    return '<span class="' + cls + '">' + m + '</span>';
  });
}

/* ---------- nav ---------- */
function renderNav(filter) {
  const rail = $('#rail');
  const q = (filter || '').trim().toLowerCase();
  const haystack = t => {
    if (!t._hay) {
      const bits = [t.label, t.title.replace(/<[^>]+>/g, ''), t.kicker, t.lead, (t.chips || []).join(' ')];
      (t.blocks || []).forEach(b => { bits.push(b.h, b.p || ''); (b.list || []).forEach(li => bits.push(li)); });
      if (t.callout) bits.push(t.callout.text || '');
      if (t.facts) { bits.push((t.facts.head || []).join(' ')); (t.facts.rows || []).forEach(r => bits.push(r.join(' '))); }
      if (t.code) { bits.push(t.code.src || ''); (t.code.more || []).forEach(m => bits.push(m.src || '')); }
      t._hay = bits.join(' ').toLowerCase();
    }
    return t._hay;
  };
  const match = t => !q || haystack(t).includes(q);

  const done = getDone();
  const totalTopics = TOPICS.filter(t => t.id !== 'home').length;
  const doneCount = TOPICS.filter(t => done.indexOf(t.id) !== -1).length;
  const progress = `<div class="rail-progress"><div class="rail-progress-bar"><i style="width:${Math.round((doneCount / totalTopics) * 100)}%"></i></div><span><b>${doneCount}</b> / ${totalTopics} studied</span></div>`;
  const homeLink = `<div class="rail-group"><a href="#/home" data-nav="home" style="--c:#2DD4BF;--c-on:#04211D"><span class="dot" style="--c:#2DD4BF"></span>Overview</a></div>`;
  const exploreItems = [{ id: '3d', label: '3D explorer', color: '#A78BFA' }].concat(
    Object.keys(LAB_PAGES).map(k => ({ id: k, label: LAB_PAGES[k].label, color: LAB_PAGES[k].color }))
  );
  const exploreLink = `<div class="rail-group"><h2>Explore</h2>${exploreItems.map(it =>
    `<a href="#/${it.id}" data-nav="${it.id}" style="--c:${it.color};--c-on:#FFF6E8"><span class="dot" style="--c:${it.color}"></span>${it.label}</a>`).join('')}</div>`;

  const groups = GROUPS.map(g => {
    const items = TOPICS.filter(t => t.group === g.id && match(t));
    if (!items.length) return '';
    return `<div class="rail-group"><h2>${g.label}</h2>${items.map(t => `
      <a href="#/${t.id}" data-nav="${t.id}" class="${done.indexOf(t.id) !== -1 ? 'done' : ''}" style="--c:${g.color};--c-on:${g.on}">
        <span class="dot" style="--c:${g.color}"></span>${t.label}${done.indexOf(t.id) !== -1 ? '<span class="tick" aria-label="studied">✓</span>' : ''}
      </a>`).join('')}</div>`;
  }).join('');

  const empty = (!groups && q) ? `<div class="rail-empty">
      ${ICON.search}
      <p>Nothing in the course matches <b>${esc(q)}</b>.</p>
      <button class="btn sm" type="button" data-clear-filter>Clear the filter</button>
    </div>` : '';
  rail.innerHTML = `
    <div class="rail-inner">
      <div class="rail-search">
        ${ICON.search}
        <input id="railFilter" type="search" placeholder="Filter topics" aria-label="Filter topics" value="${q ? esc(q) : ''}">
      </div>
      ${progress}${homeLink}${groups}${exploreLink}${empty}
    </div>`;

  const input = $('#railFilter');
  if (input) {
    input.addEventListener('input', e => {
      const v = e.target.value;
      renderNav(v);
      const again = $('#railFilter');
      if (again) { again.focus(); again.setSelectionRange(v.length, v.length); }
    });
  }
  const clearFilter = $('#rail [data-clear-filter]');
  if (clearFilter) clearFilter.addEventListener('click', () => {
    renderNav('');
    const again = $('#railFilter');
    if (again) again.focus();
  });
  if (typeof Motion !== 'undefined') Motion.elastic(rail);
}

/* ---------- view builders ---------- */
function groupOf(topic) { return GROUPS.find(g => g.id === topic.group) || GROUPS[0]; }


/* ---------- what each visualiser costs ----------
   Two numbers on every one of them: the cost of the work being animated,
   and the cost of the search that comes after it. A search that needs sorted
   data is only O(log n) once somebody has paid O(n log n) to sort it, and the
   panel says so instead of leaving the two claims side by side and unexplained. */
const COST_LINES = {
  arrayOps: {
    work: 'Index access is O(1). Insert or delete in the middle is O(n), because every element after the gap moves one slot.',
    search: 'Searching an unsorted array is O(n). Sort it once for O(n log n) and every binary search after that is O(log n).',
  },
  linearSearch: {
    work: 'This search: O(n) comparisons in the worst case, O(1) extra space, no sorted data needed.',
    search: 'This is the search itself. n comparisons worst case, 1 best, and n/2 on average when the value is there.',
  },
  binarySearch: {
    work: 'This search: O(log n) comparisons, O(1) space, and it only works on data that is already sorted.',
    search: 'The log n is not free: sorting first costs O(n log n). One search after a sort is O(n log n) overall; a thousand searches on the same sorted array still pay the sort once and then log n each.',
  },
  bubble: {
    work: 'This sort: O(n squared) comparisons in the worst case, O(n) on already sorted data, O(1) extra space, stable.',
    search: 'Afterwards: binary search on the sorted result is O(log n), and the sort that enabled it cost O(n log n) or worse.',
  },
  selection: {
    work: 'This sort: O(n squared) comparisons in every case, including sorted input, O(1) extra space, not stable.',
    search: 'Afterwards: binary search on the sorted result is O(log n); the sort cost O(n squared).',
  },
  insertion: {
    work: 'This sort: O(n squared) worst case, O(n) on nearly sorted data, O(1) extra space, stable.',
    search: 'Afterwards: binary search on the sorted result is O(log n); the sort cost up to O(n squared).',
  },
  merge: {
    work: 'This sort: O(n log n) in every case, and O(n) extra space for the merge buffer.',
    search: 'Afterwards: binary search on the sorted result is O(log n), on top of the O(n log n) the sort already paid.',
  },
  quick: {
    work: 'This sort: O(n log n) average, O(n squared) worst case, O(log n) stack space.',
    search: 'Afterwards: binary search on the sorted result is O(log n).',
  },
  listOps: {
    work: 'Insert at the head is O(1). Search, or access by position, is O(n) because you have to walk the chain.',
    search: 'A linked list has no random access, so binary search is impossible: even a sorted linked list costs O(n) to search.',
  },
  doublyOps: {
    work: 'Insert or delete next to a node you already hold is O(1). Reaching that node is the O(n) part.',
    search: 'Same as any linked list: O(n) to search, because you cannot jump to the middle.',
  },
  stackOps: {
    work: 'Push, pop and peek are O(1): the top is the only end you touch.',
    search: 'Finding a value in a stack is O(n) and destroys the stack. O(1) here is for the top, not for a search.',
  },
  queueOps: {
    work: 'Enqueue and dequeue are O(1) with a ring buffer or a head and tail pointer.',
    search: 'Finding a value in a queue is O(n). O(1) here is for the two ends, not for a search.',
  },
  hashOps: {
    work: 'Insert and lookup are O(1) average, O(n) worst when every key lands in one bucket, and resizing rehashes every key.',
    search: 'Lookup is O(1) average, which beats binary search at O(log n), but only for exact keys: a hash table cannot answer a range query or give you sorted order.',
  },
  bstInsert: {
    work: 'Insert is O(log n) while the tree stays balanced, and O(n) when the values arrive in sorted order.',
    search: 'Search on the same tree is O(log n) when balanced and O(n) when it has degenerated into a chain, which is the whole reason AVL trees exist.',
  },
  'graph-lab': {
    work: 'BFS and DFS are O(V + E) with an adjacency list. Dijkstra is O((V + E) log V) with a priority queue. Kruskal is O(E log E), dominated by sorting the edges.',
    search: 'There is no search key here: the cost is reaching every vertex once and looking at every edge once.',
  },
  'memory-lab': {
    work: 'Reading a field is O(1): the offset is a constant the compiler worked out. The layout only changes how many cache lines you touch.',
    search: 'Walking a linked structure in heap order is O(n) pointer hops, because the next node can be anywhere in memory.',
  },
  'race-lab': {
    work: 'Both sorts run on the same clock and the same data, with real comparison and swap counters.',
    search: 'After the race, searching the sorted result is O(log n) for both of them: the race is about which one gets you there first.',
  },
  'bigo-lab': {
    work: 'These are real measurements, not claims: the same sorts, timed at seven sizes.',
    search: 'The curve tells you what a search after the sort will cost: O(n log n) sorting keeps binary search at O(log n); O(n squared) sorting usually costs more than the search it enables.',
  },
  'hash-lab': {
    work: 'Insert and lookup are O(1) average. Past a load factor of 0.75 the chains grow, so it rehashes into the next prime size.',
    search: 'Lookup stays O(1) average and degrades to O(n) worst when everything collides, which is exactly what the load factor gauge is warning you about.',
  },
  'break-lab': {
    work: 'The counters are real. Sorted input takes quicksort to O(n squared) and leaves merge sort at O(n log n).',
    search: 'The input order changes the sort cost, not the search: binary search on the result is O(log n) either way.',
  },
  'recursion-lab': {
    work: 'fib without memoisation is O(2 to the n) time and O(n) stack space. Merge sort recursion is O(log n) deep.',
    search: 'Recursion depth is the search cost here: a balanced tree recurses log n deep, a degenerate one n deep.',
  },
  'avl-lab': {
    work: 'Insert and search are O(log n), held there by rotations that cost O(1) each.',
    search: 'Search is O(log n) guaranteed, not just on average: the balance factor keeps the height logarithmic on every insert order.',
  },
  'exam-lab': {
    work: 'Every answer is checked against the same rules the visualisers use.',
    search: 'The questions that ask for a complexity are checked against the table on the Every cost page.',
  },
  'grade-lab': {
    work: 'Each problem is graded on three separate lines: the fixed cases, the time budget on a large input, and whether the structure you used fits the problem.',
    search: 'The budget is what separates the approaches: O(n) finishes, O(n squared) does not, and the intended structure and its cost are shown only after you submit.',
  },
  '3d': {
    work: 'Search on this tree is O(log n) while it is balanced: one comparison per level, which is the depth you can count in the picture.',
    search: 'Insert the same values in sorted order and the tree becomes a chain: search drops to O(n). The AVL page shows the fix.',
  },
};

function costHTML(key) {
  const c = COST_LINES[key];
  if (!c) return '';
  return `<div class="viz-cost">
      <p><b>What this costs</b> ${c.work}</p>
      <p><b>The search after it</b> ${c.search}</p>
    </div>`;
}

function vizBlock(topic) {
  if (!topic.viz) return '';
  const frames = Viz.framesFor(topic.viz);
  if (!frames || !frames.length) return '';
  const algo = topic.viz.algo;
  const demo = (topic.viz.input || []).join(', ');
  const wantsTarget = algo === 'linearSearch' || algo === 'binarySearch';
  const idSafe = 'cust-' + algo;
  return `
  <div class="panel viz" data-viz="${algo}">
    <div class="panel-head">
      <div class="panel-title">Step through it</div>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
        <button class="btn sm" type="button" data-viz3d aria-pressed="false" title="Fly through this structure in 3D">3D</button>
        <label class="speed">speed
          <input type="range" min="180" max="1200" step="60" value="700" data-speed>
        </label>
      </div>
    </div>
    <div class="viz-3d" data-viz3d-host hidden></div>
    <div class="viz-stage" data-stage></div>
    <div class="stat-row" data-stats></div>
    ${costHTML(algo)}
    <div class="viz-bar">
      <button class="btn sm" data-v="prev" aria-label="Previous step">${Viz.ICON.prev}</button>
      <button class="btn sm primary" data-v="play">${Viz.ICON.play}Play</button>
      <button class="btn sm" data-v="next" aria-label="Next step">${Viz.ICON.next}</button>
      <button class="btn sm" data-v="reset" aria-label="Reset">${Viz.ICON.reset}</button>
      <div class="viz-caption"></div>
    </div>
    <div class="viz-state" data-state>
      <div class="viz-state-top">
        <span class="viz-op" data-op>init</span>
        <span class="viz-count" data-count>step 1</span>
        <button class="btn sm" type="button" data-share title="Copy a link that opens this exact step with this exact data">Share this step</button>
      </div>
      <input class="viz-scrub" type="range" min="0" max="0" step="1" value="0" data-scrub aria-label="Go to step">
      <dl class="viz-state-grid">
        <div><dt>variables</dt><dd data-vars>—</dd></div>
        <div><dt>counters</dt><dd data-metrics>—</dd></div>
        <div><dt>changed here</dt><dd data-diff>—</dd></div>
      </dl>
      <button class="btn sm" type="button" data-why>Why this step?</button>
      <p class="viz-why" data-why-text hidden></p>
    </div>
    <form class="viz-custom" data-custom novalidate>
      <div class="viz-custom-row">
        <label class="viz-custom-label" for="${idSafe}">Your own numbers</label>
        <input id="${idSafe}" class="viz-custom-input" type="text" inputmode="numeric" autocomplete="off" spellcheck="false"
               placeholder="${demo}" data-custom-input aria-describedby="${idSafe}-msg">
        ${wantsTarget ? `<label class="viz-custom-find">find
          <input type="number" min="0" max="999" inputmode="numeric" value="${topic.viz.target}" data-custom-target aria-label="The number to search for">
        </label>` : ''}
        <button class="btn sm primary" type="submit">Use mine</button>
        <button class="btn sm" type="button" data-custom-reset>Example</button>
      </div>
      <p class="viz-custom-msg" id="${idSafe}-msg" data-custom-msg role="status" aria-live="polite"></p>
    </form>
  </div>`;
}

function mountVizs(root) {
  $$('[data-viz]', root).forEach(panel => {
    const id = panel.dataset.viz;
    const topic = TOPICS.find(t => t.viz && t.viz.algo === id);
    if (!topic) return;
    const stage = $('[data-stage]', panel);
    const bar = $('.viz-bar', panel);
    const stats = $('[data-stats]', panel);
    let speed = 700;

    const opEl = $('[data-op]', panel), countEl = $('[data-count]', panel);
    const varsEl = $('[data-vars]', panel), metricsEl = $('[data-metrics]', panel);
    const diffEl = $('[data-diff]', panel), scrub = $('[data-scrub]', panel);

    let s3d = null, s3dOn = false;
    function sceneFor(fr) {
      const t = topic.viz.type;
      if (t === 'bars') return ThreeD.Scenes.bars(fr);
      if (t === 'list') return ThreeD.Scenes.list(fr);
      if (t === 'stack') return ThreeD.Scenes.stack(fr);
      if (t === 'queue') return ThreeD.Scenes.queue(fr);
      if (t === 'hash') return ThreeD.Scenes.hash(fr);
      if (t === 'tree') return ThreeD.Scenes.tree(fr);
      return ThreeD.Scenes.cells(fr);
    }

    const onStep = (i, fr, prev, total) => {
      panel._lastFrame = fr;
      if (s3dOn && s3d) s3d.update(sceneFor(fr), fr.cap);
      /* the tree and the linked lists hand their nodes to the ragdoll after
         every step, so a running animation still drives them */
      if (!s3dOn && typeof Ragdoll !== 'undefined') Ragdoll.sync(stage);
      const info = Viz.stepInfo(fr, prev);
      if (Sound.audible()) { if (info.op === 'swap') Sound.play('swap'); else if (info.op === 'compare') Sound.play('compare'); }
      if (opEl) opEl.textContent = info.op;
      if (countEl) countEl.textContent = 'step ' + (i + 1) + ' / ' + total;
      if (varsEl) varsEl.textContent = info.vars;
      if (metricsEl) metricsEl.textContent = info.metrics;
      if (diffEl) diffEl.textContent = info.diff || (prev ? 'nothing changed, this step only reports' : 'first step, nothing before it');
      if (scrub) { scrub.max = String(total - 1); scrub.value = String(i); }
      if (countEl) countEl.dataset.step = String(i);
    };

    const build = (viz, jump) => {
      if (panel._player) panel._player.destroy();
      const frames = Viz.framesFor(viz);
      const player = Viz.Player(stage, bar, stats, frames, viz.type, { onStep });
      player.setSpeed(speed);
      if (jump) player.goto(jump); else player.paint();
      panel._frames = frames;
      panel._player = player;
      panel._viz = viz;
    };
    let startViz = topic.viz;
    if (panel.dataset.linkData) {
      const lr = Viz.parseList(panel.dataset.linkData, { algo: topic.viz.algo, target: topic.viz.target });
      if (lr.ok) startViz = Object.assign({}, topic.viz, { input: lr.values, target: lr.target });
    }
    build(startViz, (panel.dataset.jump ? Number(panel.dataset.jump) : 0));

    if (scrub) scrub.addEventListener('input', e => panel._player.goto(Number(e.target.value)));
    ['next', 'prev', 'play', 'reset'].forEach(k => {
      const b = $('[data-v="' + k + '"]', panel);
      if (!b) return;
      b.addEventListener('click', () => {
        if (typeof Sound === 'undefined') return;
        Sound.play(k === 'prev' || k === 'reset' ? 'back' : 'step');
      });
    });
    const whyBtn = $('[data-why]', panel);
    const whyText = $('[data-why-text]', panel);
    if (whyBtn && whyText) whyBtn.addEventListener('click', () => {
      const i = panel._player.index();
      const fr = panel._frames[i], prev = i ? panel._frames[i - 1] : null;
      const viz = panel._viz || topic.viz;
      whyText.hidden = false;
      whyText.textContent = Viz.explain(viz.algo, fr, prev);
      whyBtn.textContent = 'Why this step?';
    });
    const shareBtn = $('[data-share]', panel);
    if (shareBtn) shareBtn.addEventListener('click', async () => {
      const viz = panel._viz || topic.viz;
      const data = (viz.input || []).join(',');
      const step = panel._player.index();
      const url = location.origin + location.pathname + '#/' + topic.id + '?d=' + encodeURIComponent(data) + '&s=' + step;
      const done = () => { shareBtn.textContent = 'Copied'; setTimeout(() => { shareBtn.textContent = 'Share this step'; }, 1600); };
      try { await navigator.clipboard.writeText(url); done(); }
      catch (e) {
        history.replaceState(null, '', '#/' + topic.id + '?d=' + encodeURIComponent(data) + '&s=' + step);
        done();
      }
    });

    $('[data-v="play"]', panel).addEventListener('click', () => panel._player.play());
    $('[data-v="prev"]', panel).addEventListener('click', () => panel._player.prev());
    $('[data-v="next"]', panel).addEventListener('click', () => panel._player.next());
    $('[data-v="reset"]', panel).addEventListener('click', () => panel._player.reset());

    const sp = $('[data-speed]', panel);
    if (sp) {
      const paintSlider = () => {
        const min = Number(sp.min) || 180, max = Number(sp.max) || 1200;
        const pct = Math.round(((Number(sp.value) - min) / (max - min)) * 100);
        sp.style.setProperty('--val', pct + '%');
      };
      paintSlider();
      sp.addEventListener('input', e => {
        paintSlider();
        speed = 1300 - Number(e.target.value);
        if (panel._player) panel._player.setSpeed(speed);
      });
    }

    /* ---------- the 3D mode ----------
       The same frame the flat view is drawing, mapped into space by the
       shared stage: bars become columns, a stack becomes a tower, a hash
       table becomes buckets with chains hanging off them. Same camera
       feel as the tree explorer, same HUD, same step data. */
    const s3dHost = $('[data-viz3d-host]', panel);
    const s3dBtn = $('[data-viz3d]', panel);
    if (s3dBtn && s3dHost && typeof ThreeD !== 'undefined' && ThreeD.Stage) {
      s3dBtn.addEventListener('click', () => {
        s3dOn = !s3dOn;
        s3dBtn.classList.toggle('primary', s3dOn);
        s3dBtn.setAttribute('aria-pressed', s3dOn ? 'true' : 'false');
        s3dHost.hidden = !s3dOn;
        const flat = $('[data-stage]', panel);
        if (flat) flat.hidden = s3dOn;
        if (s3dOn) {
          if (!s3d) s3d = ThreeD.Stage.mount(s3dHost, {});
          const fr = panel._lastFrame;
          if (fr) s3d.update(sceneFor(fr), fr.cap);
          s3d.refit();
        }
      });
    }

    const form = $('[data-custom]', panel);
    if (form) {
      const input = $('[data-custom-input]', form);
      const tEl = $('[data-custom-target]', form);
      const msg = $('[data-custom-msg]', form);
      const say = (text, ok) => {
        msg.textContent = text;
        msg.className = 'viz-custom-msg ' + (ok ? 'ok' : 'bad');
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      };
      form.addEventListener('submit', e => {
        e.preventDefault();
        const res = Viz.parseList(input.value, { algo: topic.viz.algo, target: tEl ? tEl.value : null });
        if (!res.ok) { say(res.error, false); return; }
        build(Object.assign({}, topic.viz, { input: res.values, target: res.target }), 0);
        input.value = res.values.join(', ');
        if (tEl && res.target != null) tEl.value = res.target;
        say(res.note, true);
      });
      const back = $('[data-custom-reset]', form);
      if (back) back.addEventListener('click', () => {
        build(topic.viz);
        input.value = '';
        if (tEl) tEl.value = topic.viz.target;
        say('Back to the built-in example.', true);
      });
    }
  });
}

function blocksHTML(topic) {
  if (!topic.blocks) return '';
  return `<div class="blocks">${topic.blocks.map(b => `
    <div class="block">
      <h3>${b.h}</h3>
      ${b.p ? `<p>${b.p}</p>` : ''}
      ${b.list ? `<ul>${b.list.map(li => `<li>${li}</li>`).join('')}</ul>` : ''}
    </div>`).join('')}</div>`;
}

function calloutHTML(c) {
  if (!c) return '';
  const icon = c.tone === 'tip' ? ICON.tip : c.tone === 'warn' ? ICON.warn : ICON.info;
  return `<div class="callout ${c.tone || 'info'}">${icon}<div>${c.text}</div></div>`;
}

function codeHTML(code) {
  if (!code) return '';
  const variants = [{ label: 'C++', title: code.title, src: code.src, lang: 'cpp' }].concat(code.more || []);
  if (variants.length === 1) {
    return `<div class="code">
    <div class="code-head"><span class="code-file">${code.title}</span><button class="btn sm" data-copy>${ICON.copy}Copy</button></div>
    <div class="code-pane on" data-code-pane="0"><pre><code>${highlight(code.src, 'cpp')}</code></pre></div>
  </div>`;
  }
  return `<div class="code">
    <div class="code-head">
      <span class="code-file">${variants[0].title}</span>
      <div class="code-tabs">${variants.map((v, i) => `<button class="code-tab${i === 0 ? ' on' : ''}" data-code-tab="${i}" data-title="${v.title}">${v.label}</button>`).join('')}</div>
      <button class="btn sm" data-copy>${ICON.copy}Copy</button>
    </div>
    ${variants.map((v, i) => `<div class="code-pane${i === 0 ? ' on' : ''}" data-code-pane="${i}"><pre><code>${highlight(v.src, v.lang || 'cpp')}</code></pre></div>`).join('')}
  </div>`;
}

function tableHTML(f) {
  if (!f) return '';
  return `<div class="table-wrap"><table>
    <thead><tr>${f.head.map((h, i) => `<th class="${i === 0 ? '' : 'mono'}">${h}</th>`).join('')}</tr></thead>
    <tbody>${f.rows.map(r => `<tr>${r.map((c, i) => `<td class="${i === 0 ? '' : 'mono'}">${c}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function quizHTML(quiz) {
  if (!quiz) return '';
  return `<div class="blocks">${quiz.map((q, i) => `
    <div class="block">
      <h3>${i + 1}. ${q.q}</h3>
      <button class="btn sm" data-reveal="${i}" style="margin-top:10px">Show answer</button>
      <p data-answer="${i}" hidden style="margin-top:10px">${q.a}</p>
    </div>`).join('')}</div>`;
}

function pagerHTML(topic) {
  const i = ORDER.indexOf(topic.id);
  const prev = ORDER[i - 1], next = ORDER[i + 1];
  const label = id => id === 'home' ? 'Overview' : (TOPICS.find(t => t.id === id) || {}).label || id;
  return `<div class="pager">
    ${prev ? `<a href="#/${prev}"><div class="dir">Previous</div><div class="t">${label(prev)}</div></a>` : '<span style="flex:1"></span>'}
    ${next ? `<a class="next" href="#/${next}"><div class="dir">Next</div><div class="t">${label(next)}</div></a>` : '<span style="flex:1"></span>'}
  </div>`;
}

function topicHTML(topic) {
  const g = groupOf(topic);
  return `
  <article style="--accent:${g.color};--accent-2:${g.color};--accent-on:${g.on}">
    <header class="view-head">
      <div class="kicker">${topic.kicker}</div>
      <h1 tabindex="-1">${topic.title}</h1>
      <p class="lead">${topic.lead}</p>
      ${topic.chips ? `<div class="chiprow">${topic.chips.map(c => `<span class="chip mono">${c}</span>`).join('')}</div>` : ''}
    </header>
    ${vizBlock(topic)}
    ${blocksHTML(topic)}
    ${calloutHTML(topic.callout)}
    ${codeHTML(topic.code)}
    ${tableHTML(topic.facts)}
    ${quizHTML(topic.quiz)}
    <div class="study-row">
      <button class="btn sm study-btn${isDone(topic.id) ? ' on' : ''}" data-study="${topic.id}">
        ${isDone(topic.id) ? 'Studied ✓' : 'Mark as studied'}
      </button>
      <span class="study-note">saved in this browser, nothing leaves your machine</span>
    </div>
    ${pagerHTML(topic)}
  </article>`;
}

/* ---------- lab pages ---------- */
const LAB_PAGES = {
  'memory-lab': {
    label: 'Memory visualiser',
    color: '#3DDC97',
    kicker: 'Explore · Memory',
    title: 'Where the <em>bytes</em> go',
    lead: 'A stack frame and a heap block, byte by byte, with the addresses the machine really uses. The offsets are computed from each field\'s size and alignment, not drawn by hand, so the padding you see is the padding a compiler would insert.',
    chips: ['addresses', 'pointer arrows', 'padding', 'alignment', 'endianness'],
    mount: host => Labs.Memory.mount(host),
    blocks: [
      { h: 'Why there is padding at all', p: 'A double has to start on an address that is a multiple of 8, an int on a multiple of 4. The compiler cannot reorder your fields, so when the next field would land on a bad address it leaves a gap. Those gaps are the padding, and they are why sizeof(struct) is bigger than the sum of its fields.' },
      { h: 'Why the order of the fields matters', p: 'Put the char first and the padding shrinks, because the small field fits into bytes that would otherwise be skipped. Reordering fields from largest to smallest is a real trick, and it is worth a mark in an exam question about struct size.' },
      { h: 'Pointers are just addresses', p: 'The pointer on the stack holds one number: the address of the heap block. That is the whole of a linked list, a tree and a graph. When the block is freed and the pointer is not cleared, you get a dangling pointer, and the address still looks perfectly valid.' },
      { h: 'Endianness', p: 'Little endian stores the least significant byte first. Big endian stores the most significant first. The bytes on the wire and in a file are ordered too, which is why network code uses htons and ntohl.' },
    ],
  },
  'graph-lab': {
    label: 'Graph playground',
    color: '#FF7A6B',
    kicker: 'Explore · Graphs',
    title: 'Build a graph, <em>run it</em>',
    lead: 'A weighted graph you can rearrange. Drag any node, click one to make it the start, then run BFS, DFS, Dijkstra or Kruskal and step through it. The frontier, the visited set and the distance table are read from the algorithm as it runs, not drawn in advance.',
    chips: ['drag nodes', 'BFS', 'DFS', 'Dijkstra', 'Kruskal'],
    mount: host => Labs.Graph.mount(host),
    blocks: [
      { h: 'What the colours mean', p: 'Yellow is the node being worked on, cyan is the frontier (the queue, the stack or the unsettled set), green is settled or visited. The edge that is highlighted is the one the algorithm is looking at in this step.' },
      { h: 'Why BFS and Dijkstra are not the same', p: 'BFS counts edges, so it finds the path with the fewest hops. Dijkstra counts weight, so it finds the cheapest path. On an unweighted graph they agree; on this one they do not, which is the whole reason the two algorithms both exist.' },
      { h: 'Why Kruskal needs union-find', p: 'Kruskal walks the edges in weight order and takes one unless its two ends are already connected. Deciding that quickly is what union-find is for: near constant time per edge, which is what makes the whole algorithm O(E log E), dominated by the sort.' },
    ],
  },
  'race-lab': {
    label: 'Race mode',
    color: '#FFB84D',
    kicker: 'Explore · Race',
    title: 'Two sorts, <em>one clock</em>',
    lead: 'The same array, run through two sorts at the same speed, one step each per tick. The counters are the real ones the algorithms produce, so you are watching the algorithms compete and nothing else.',
    chips: ['side by side', 'live counters', 'same data'],
    mount: host => Labs.Race.mount(host),
    blocks: [
      { h: 'What to watch', p: 'Comparisons and swaps are counted separately because they are not the same cost. Merge sort never swaps inside the array, it writes into a temporary buffer, which is why its swap counter stays at zero while it still does all the comparisons.' },
      { h: 'Why the winner changes with the data', p: 'On random data quicksort usually wins. On nearly sorted data insertion sort wins by a mile, because it does one comparison per element and stops. Change the data a few times and watch the ranking move: that is why "which sort is fastest" has no answer without the input.' },
    ],
  },
  'bigo-lab': {
    label: 'Big-O bench',
    color: '#A78BFA',
    kicker: 'Explore · Cost',
    title: 'The curve, <em>measured</em>',
    lead: 'The real sorting code, run on random data at seven sizes, counting every comparison. The line you see is what the code did; the three faint curves are O(n), O(n log n) and O(n squared) fitted to the largest size, so you can see which one the measurement is riding on.',
    chips: ['measured', 'n to 2048', 'comparisons'],
    mount: host => Labs.BigO.mount(host),
    blocks: [
      { h: 'Why the plot is on log axes', p: 'On a linear axis O(n squared) leaves the screen at n = 200 while the O(n log n) line looks flat, which hides the shape. Both axes here are logarithmic, so a straight line means a power law and the slope is the exponent.' },
      { h: 'What the doubling test tells you', p: 'Double n and read the new count. Bubble sort roughly quadruples, merge sort a little more than doubles. That ratio is the complexity, and it is a better answer in an exam than quoting a formula you cannot defend.' },
    ],
  },
  'hash-lab': {
    label: 'Hash lab',
    color: '#A78BFA',
    kicker: 'Explore · Hashing',
    title: 'Keys, collisions, <em>rehash</em>',
    lead: 'Type your own keys and watch them land in the bucket the modulo picks. Collisions chain, the load factor climbs, and when it passes 0.75 the table doubles to the next prime and every key is reinserted.',
    chips: ['your keys', 'chaining', 'load factor', 'rehash'],
    mount: host => Labs.Hash.mount(host),
    blocks: [
      { h: 'Why the size is prime', p: 'If the table size shares a factor with the keys, the hashes collapse onto a few buckets. Prime sizes spread sequential and patterned keys far better, which is why real tables pick a prime or a power of two with a good mixing function.' },
      { h: 'What the load factor buys you', p: 'Load factor is keys divided by buckets. Chains get longer as it climbs, so the average lookup goes from O(1) to O(n) if you never rehash. 0.75 is the usual compromise: rehash early and you waste memory, rehash late and the chains hurt.' },
      { h: 'Why rehashing is expensive but rare', p: 'A rehash touches every key once, O(n), but it happens after n inserts, so the cost spread across all of them is constant. That is amortised O(1), the same argument as a growing array.' },
    ],
  },
  'break-lab': {
    label: 'Break it on purpose',
    color: '#FF7A6B',
    kicker: 'Explore · Worst case',
    title: 'The input that <em>ruins</em> it',
    lead: 'The same sort on sorted, reversed, all-equal and sawtooth data. The comparison counts come from running the code, so the worst case is measured rather than asserted.',
    chips: ['worst case', 'real counters', 'four inputs'],
    mount: host => Labs.Break.mount(host),
    blocks: [
      { h: 'What the collapse looks like', p: 'Pick quicksort and read down the sorted column: the count grows with n squared while the random column grows with n log n. That gap is the difference between a usable sort and a hang, and it is why real implementations shuffle or pick a median pivot.' },
      { h: 'Which sorts do not care', p: 'Switch to merge sort and every column is the same. It splits by position, not by value, so the input order cannot change the shape of the recursion. That predictability is worth the extra memory in a lot of systems.' },
    ],
  },
  'recursion-lab': {
    label: 'Call stack',
    color: '#5AA9FF',
    kicker: 'Explore · Recursion',
    title: 'The stack is the <em>recursion</em>',
    lead: 'Every recursive call pushes a frame, and every return pops one. This is the actual stack the code built, frame by frame, with the arguments and the local result on each one.',
    chips: ['frames', 'push and pop', 'locals'],
    mount: host => Labs.Recursion.mount(host),
    blocks: [
      { h: 'Why fib explodes', p: 'fib(5) makes 15 calls to return one number, because fib(3) is recomputed for every branch above it. Watch the stack: it never gets deep, but it gets busy. That is exponential time with linear space, and the memoised version fixes exactly this.' },
      { h: 'Why merge sort is different', p: 'Merge sort goes deep before it does any work: the stack fills down to a single element, then unwinds while merging. The depth is log n, which is why it cannot overflow the stack on any input a course will give you.' },
    ],
  },
  'avl-lab': {
    label: 'Self-balancing tree',
    color: '#3DDC97',
    kicker: 'Explore · AVL',
    title: 'It fixes itself <em>on the way up</em>',
    lead: 'Insert 10, 20, 30, 40, 50, 25 into an AVL tree and watch the rotations. The balance factor beside every node is left height minus right height, recomputed by the same code that decides whether to rotate.',
    chips: ['AVL', 'rotations', 'balance factors'],
    mount: host => Labs.AVL.mount(host),
    blocks: [
      { h: 'Why the rotation works', p: 'A rotation changes which node is on top without changing the in-order order of the keys. That is the whole trick: the tree is still a search tree afterwards, only shorter. Two or three pointer moves restore the height guarantee.' },
      { h: 'The four cases', p: 'Left-left and right-right need one rotation. Left-right and right-left need two, because the unbalanced grandchild is on the inside. Read the log as the insertions go in and you can name the case before the code does.' },
      { h: 'What it costs', p: 'Every insert walks one root-to-leaf path, O(log n), and does at most two rotations. That is why an AVL tree guarantees O(log n) search even when the input arrives sorted, which is exactly the case that turns a plain BST into a linked list.' },
    ],
  },
  'exam-lab': {
    label: 'Exam drill',
    color: '#2DD4BF',
    kicker: 'Explore · Practice',
    title: 'Drill, <em>then drill again</em>',
    lead: (typeof QUESTION_BANK !== 'undefined' ? QUESTION_BANK.length : 24) + ' questions in the shape of the exam: pick the structure, trace the code, state the cost. Questions you miss come back first, questions you get right come back later, and the wrong list is kept in this browser.',
    chips: ['spaced repetition', 'wrong-answer list', 'saved locally'],
    mount: host => Labs.Exam.mount(host),
    blocks: [
      { h: 'How the boxes work', p: 'Every question sits in box 1, 2 or 3. Right moves it up a box and it comes back later; wrong drops it to box 1 and it comes back immediately. That is Leitner, the simplest spaced repetition that works.' },
      { h: 'What the wrong list is for', p: 'The questions you have missed are the ones to revise the night before, not the ones you already know. Read the explanation on each one and say the reason out loud: that is what the exam wants written down.' },
    ],
  },
  'grade-lab': {
    label: 'Autograder',
    color: '#5AA9FF',
    kicker: 'Explore · Autograder',
    title: 'Run it <em>against the tests</em>',
    lead: 'Six problems, each a scenario rather than a title: a million IDs, the top ten scores, ten thousand range sums, brackets at scale, two sorted lists, a shortest path. Pick the structure, write it, and it is graded on three separate lines: right answers, the time budget on a large input, and whether the approach fits. JavaScript, Python and C++.',
    chips: ['3 languages', '3-part grading', '2s limit'],
    mount: host => Labs.Grade.mount(host),
    blocks: [
      { h: 'Python is real, C++ is a subset, and both say so', p: 'Python runs on CPython compiled to WebAssembly, the real interpreter, loaded only when you pick Python. C++ runs on a subset interpreter written for this page: declarations, arrays, structs, functions, loops, cin and cout. It refuses templates, the STL containers, classes and pointers with a named reason instead of guessing, because code that passes here and then fails under g++ would be worse than no C++ at all. Every problem also has a JavaScript and a Python version, one click away.' },
      { h: 'What the three lines mean', p: 'Right answers is the fixed cases, including the awkward ones. Time budget runs the same program on a large input and times it against a limit that only the right approach can meet: a list scanned per ID is O(n squared) and will not finish, a hash set will. Approach reads your code for the structure the problem is asking for, and says plainly when it cannot find it, even if the tests pass.' },
      { h: 'What the worker is and is not', p: 'Each run happens in a worker so an infinite loop is killed after two seconds instead of freezing the page. It is not a security sandbox: the code still runs on your machine with your page. Only run code you wrote yourself.' },
    ],
  },
};

function labHTML(page) {
  return `
  <article style="--accent:${page.color};--accent-2:${page.color};--accent-on:#111014">
    <header class="view-head">
      <div class="kicker">${page.kicker}</div>
      <h1 tabindex="-1">${page.title}</h1>
      <p class="lead">${page.lead}</p>
      ${page.chips ? `<div class="chiprow">${page.chips.map(c => `<span class="chip mono">${c}</span>`).join('')}</div>` : ''}
    </header>
    <div class="panel lab-panel">
      <div class="panel-head"><div class="panel-title">${page.label}</div></div>
      <div id="labHost" class="lab-host"></div>
      ${costHTML(page.id)}
    </div>
    <div class="blocks">${page.blocks.map(b => `<div class="block"><h3>${b.h}</h3><p>${b.p}</p></div>`).join('')}</div>
    <div class="pager">
      <a href="#/3d"><div class="dir">Explore</div><div class="t">3D explorer</div></a>
      <a class="next" href="#/trees"><div class="dir">Related</div><div class="t">Binary search tree and traversals</div></a>
    </div>
  </article>`;
}

/* ---------- 3D explorer ---------- */
function threeDHTML() {
  return `
  <article style="--accent:#A78BFA;--accent-2:#00d9ff;--accent-on:#FFF6E8">
    <header class="view-head">
      <div class="kicker">Explore · 3D</div>
      <h1 tabindex="-1">The tree, <em>in space</em></h1>
      <p class="lead">The binary search tree from the trees page, built out in three dimensions. Every node sits at a real 3D point, each depth level is its own ring, and the camera is a perspective camera you fly yourself. Nothing here is a flat box with a shadow painted on it: move the camera and the nodes move the way real objects move.</p>
      <div class="chiprow">
        <span class="chip mono">perspective</span>
        <span class="chip mono">W A S D</span>
        <span class="chip mono">drag to orbit</span>
        <span class="chip mono">node jump</span>
      </div>
    </header>

    <div class="panel three-panel">
      <div class="panel-head">
        <div class="panel-title">The tree, in 3D or flat</div>
        <div class="panel-sub">switch between the 3D cone and a flat 2D tree · drag to orbit · scroll or pinch to zoom · W A S D or arrows to fly · [ ] to jump nodes</div>
      </div>
      <div id="threeHost" class="three-host"></div>
      ${costHTML('3d')}
    </div>

    <div class="blocks">
      <div class="block">
        <h3>What you are looking at</h3>
        <p>Nine values inserted into a binary search tree: <b>50</b> at the top, then 30 and 70, then their children, down to 35 and 65 at the bottom. Each value became a node at a fixed point in 3D space. The rings on the floor are the depth levels: one ring per level, and the ring gets wider the deeper you go. The lines are parent-to-child edges. The camera is a real perspective camera, so nodes further from you are drawn smaller and the edges converge the way they would on a photograph.</p>
      </div>
      <div class="block">
        <h3>Why it is shaped like this</h3>
        <p>A tree has two coordinates that matter: how deep a node is, and where it sits in sorted order. Depth is the vertical axis, so going down a level means going one ring out. The order around each ring is sorted order, which is why the whole thing reads as a spiral: in-order traversal walks around the cone from the inside out.</p>
        <p>That shape is also a picture of the tree's cost. A balanced tree of nine values is three levels deep and looks short and wide. Insert the same values in sorted order and the tree becomes a chain, one node per ring, and the cone turns into a long spike: that is the O(n) degenerate case you are expected to recognise in an exam.</p>
      </div>
      <div class="block">
        <h3>What each control does</h3>
        <ul>
          <li><b>W A S D</b> or the <b>arrow keys</b>: fly forward, back, left and right. Hold a key and the camera keeps moving.</li>
          <li><b>Q</b> and <b>E</b>: drop and rise. The buttons under the scene do the same thing on a phone.</li>
          <li><b>Drag</b>: orbit. Drag left or right to swing around the tree, up or down to look from above or below.</li>
          <li><b>Scroll</b> or <b>pinch</b>: move along the direction you are looking, which is the zoom.</li>
          <li><b>[</b> and <b>]</b>, or the buttons under the scene: jump to the previous or next node in sorted order. The camera flies to that node and the panel below explains it.</li>
          <li><b>Home</b>: jump back to the root. <b>R</b>: put the camera back where it started.</li>
        </ul>
        <p>The readout on the scene shows where the camera is (x, y, z), which way it faces, and which node is in focus.</p>
      </div>
      <div class="block">
        <h3>Why 3D and not a picture</h3>
        <p>On the flat trees page you see the shape of the tree but you cannot see how the levels sit relative to each other, and a deep tree gets squashed to fit the width. Here the depth axis is real space: a chain of ten nodes is visibly longer than a balanced tree of ten, and you can stand under it and look up. Rotating is the part that makes it click, because a tree that looks balanced from the front can be lopsided from the side.</p>
      </div>
    </div>

    <div class="callout tip">${ICON.tip}<div>Focus a node with <b>[</b> and <b>]</b> and read the panel under the scene. It gives the depth, the children, and the exact path from the root, which is the trace you write in an exam.</div></div>

    <div class="pager">
      <a href="#/trees"><div class="dir">Related</div><div class="t">Binary search tree and traversals</div></a>
      <a class="next" href="#/graphs"><div class="dir">Related</div><div class="t">Graphs and BFS</div></a>
    </div>
  </article>`;
}

/* ---------- home ---------- */
function homeHTML() {
  const course = TOPICS.filter(t => t.group !== 'reference');
  const refs = TOPICS.filter(t => t.group === 'reference');
  const totalTopics = TOPICS.filter(t => t.id !== 'home').length;
  const doneCount = getDone().filter(id => id !== 'home').length;
  const vizCount = course.filter(t => t.viz).length;
  const qCount = (typeof QUESTION_BANK !== 'undefined' && QUESTION_BANK.length) ? QUESTION_BANK.length : 0;
  const refGroup = GROUPS.find(g => g.id === 'reference') || GROUPS[GROUPS.length - 1];

  const row = (t, g, i) => `
      <a class="idx-row" href="#/${t.id}" style="--c:${g.color}">
        <span class="idx-k">${String(i + 1).padStart(2, '0')}</span>
        <span class="idx-t">${t.label}${isDone(t.id) ? '<span class="idx-done" aria-label="studied">✓</span>' : ''}</span>
        <span class="idx-d">${(t.chips || []).slice(0, 2).join(' · ')}</span>
        <span class="idx-go" aria-hidden="true">→</span>
      </a>`;

  const sections = GROUPS.filter(g => g.id !== 'reference').map((g, gi) => {
    const items = course.filter(t => t.group === g.id);
    if (!items.length) return '';
    return `
    <div class="idx-head">
      <span class="n">${String(gi + 1).padStart(2, '0')}</span>
      <h2>${g.label}</h2>
      <span class="c">${items.length} topic${items.length === 1 ? '' : 's'}</span>
    </div>${items.map((t, i) => row(t, g, i)).join('')}`;
  }).join('');

  return `
  <div style="--accent:var(--brand);--accent-2:var(--brand-2)">
    <section class="hero">
      <div class="hero-grid">
        <div>
          <div class="hero-tag"><i></i>Built for the Data Structures course</div>
          <h1 tabindex="-1">Every structure,<br><em>step by step</em>.</h1>
          <p>Arrays, pointers, Big-O, searching, five sorts, linked lists, stacks, queues, hash tables, trees and graphs. Each one animates, each one shows the C++ and the cost, and none of it needs an account.</p>
          <div class="hero-actions">
            <a class="btn primary" href="#/foundations">Start at the beginning</a>
            <a class="btn" href="#/cheat">Complexity cheat sheet</a>
          </div>
        </div>
        <aside class="hero-aside" aria-label="What is in the course">
          <div class="ga-head">In the course</div>
          <dl class="ga">
            <div><dt>Topics</dt><dd>${totalTopics}</dd></div>
            <div><dt>Step-throughs</dt><dd>${vizCount}</dd></div>
            <div><dt>Drill questions</dt><dd>${qCount}</dd></div>
            <div><dt>Studied</dt><dd>${doneCount} / ${totalTopics}</dd></div>
          </dl>
          <div class="ga-foot">Your progress is saved in this browser. Nothing leaves your machine.</div>
        </aside>
      </div>
    </section>

    <div class="section-label">The course, in order</div>
    <div class="idx">${sections}</div>

    <div class="section-label">Reference</div>
    <div class="idx">${refs.map((t, i) => row(t, refGroup, i)).join('')}</div>

    <div class="section-label">How to use it</div>
    <div class="blocks">
      <div class="block">
        <h3>Read, then press play</h3>
        <p>Every topic opens with the idea in plain language. Under it there is a step-through: press play, or step forward one frame at a time, and the caption tells you what the algorithm just did. Slow it down if a partition or a merge goes past too fast.</p>
      </div>
      <div class="block">
        <h3>Then read the code</h3>
        <p>The C++ is the version you can write in an exam or a lab: no clever library shortcuts, the same loops you will trace on paper. The table under it gives the complexity you are expected to state.</p>
      </div>
      <div class="block">
        <h3>Then answer the questions</h3>
        <p>The practice page has the kind of question that turns up on revision sheets: pick the structure, trace the code, state the cost. Answer before you open the answer, or it does not count.</p>
      </div>
    </div>

    <div class="section-label">Take it with you</div>
    <div class="takeaway">
      <button class="btn" data-export="print">Print / save as PDF</button>
      <button class="btn primary" data-export="file">Download one offline file</button>
      <button class="btn" data-export="install">Install as an app</button>
      <p class="takeaway-note">The offline file is a single HTML page with the CSS and the code inside it, so it opens with no network and no server. Installing adds sorting shit to your home screen and caches it for offline use.</p>
    </div>

    <div class="section-label">Your data</div>
    ${dataPanelHTML()}
  </div>`;
}

/* ---------- your data ----------
   Two things this site remembers about you, both in this browser only, and
   both behind a press and hold because neither can be undone. */
function dataPanelHTML() {
  const done = getDone().length;
  const total = TOPICS.filter(t => t.id !== 'home').length;
  const exam = (typeof Labs !== 'undefined' && Labs.Exam && Labs.Exam.stats) ? Labs.Exam.stats() : { seen: 0, right: 0, wrong: 0 };
  const examLine = exam.seen
    ? `<span><b>${exam.seen}</b> exam answers · <b>${exam.right}</b> right · <b>${exam.wrong}</b> still wrong</span>`
    : '<span>no exam answers yet</span>';
  return `
  <div class="data-panel" id="dataPanel">
    <div class="data-stats">
      <span><b>${done}</b> of ${total} topics marked studied</span>
      ${examLine}
    </div>
    <p class="data-note">Both of these are stored in this browser and nowhere else. Each button needs a press and hold: a stray tap should not be able to throw away a term of revision.</p>
    <div class="data-actions">
      <button class="btn hold" type="button" data-hold="progress"${done ? '' : ' disabled'}>${done ? 'Hold to reset progress' : 'No progress saved yet'}</button>
      <button class="btn hold" type="button" data-hold="exam"${exam.seen ? '' : ' disabled'}>${exam.seen ? 'Hold to clear exam history' : 'No exam history yet'}</button>
    </div>
  </div>`;
}

function wireData() {
  const panel = $('#dataPanel');
  if (!panel || typeof Motion === 'undefined') return;
  const refresh = () => {
    const holder = $('#dataPanel');
    if (!holder) return;
    holder.outerHTML = dataPanelHTML();
    wireData();
    const f = $('#railFilter');
    renderNav(f ? f.value : '');
  };
  $$('[data-hold]', panel).forEach(btn => {
    Motion.hold(btn, {
      onConfirm: () => {
        if (btn.dataset.hold === 'progress') setDone([]);
        if (btn.dataset.hold === 'exam' && typeof Labs !== 'undefined' && Labs.Exam && Labs.Exam.clear) Labs.Exam.clear();
        refresh();
      },
    });
  });
}

/* ---------- sound ---------- */
/* Comparison and swap beeps. Off until asked for, remembered in this browser. */
/* A short burst of the site's own colours, for the moment something is right.
   Plain DOM and CSS, no canvas, and nothing at all when motion is reduced. */
function burst(x, y, level) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lv = Math.max(0, Math.min(3, level || 0));
  const cx = x == null ? window.innerWidth / 2 : x;
  const cy = y == null ? window.innerHeight / 2 : y;
  const colours = ['#ff2d95', '#ffd83d', '#2ae0ff', '#ff7a1a', '#3ddc84'];
  // one layer per level, each wider and later than the one before it, so a
  // long run of right answers reads as a bigger event without getting longer
  const waves = 1 + lv;
  for (let w = 0; w < waves; w++) {
    const host = document.createElement('div');
    host.className = 'burst';
    host.setAttribute('aria-hidden', 'true');
    host.style.left = cx + 'px';
    host.style.top = cy + 'px';
    const count = 8 + w * 3;
    const spread = 26 + w * 15;
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('i');
      const a = (i / count) * Math.PI * 2 + w * 0.42;
      bit.style.setProperty('--dx', (Math.cos(a) * (spread + (i % 3) * 9)).toFixed(1) + 'px');
      bit.style.setProperty('--dy', (Math.sin(a) * (spread + (i % 3) * 9)).toFixed(1) + 'px');
      bit.style.background = colours[(i + w) % colours.length];
      bit.style.animationDelay = (w * 70 + (i % 4) * 10) + 'ms';
      bit.style.width = bit.style.height = (w ? 9 : 8) + 'px';
      host.appendChild(bit);
    }
    if (w === 0) {
      const ring = document.createElement('span');
      ring.className = 'burst-ring';
      host.appendChild(ring);
    }
    document.body.appendChild(host);
    setTimeout(() => host.remove(), 900 + w * 90);
  }
}

/* ---------- router ---------- */
let current = 'home';

function route() {
  const rawHash = location.hash.replace(/^#\/?/, '') || 'home';
  const qSplit = rawHash.split('?');
  const id = decodeURIComponent(qSplit[0]).trim();
  const params = new URLSearchParams(qSplit[1] || '');
  const linkData = params.get('d');
  const linkStep = params.get('s');
  const topic = TOPICS.find(t => t.id === id);
  const lab = LAB_PAGES[id];
  const view = id === '3d' ? '3d' : (lab ? id : (topic ? topic.id : 'home'));
  current = view;
  const main = $('#view');
  if (typeof ThreeD !== 'undefined' && ThreeD.stop) ThreeD.stop();

  if (view === 'home') main.innerHTML = homeHTML();
  else if (view === '3d') main.innerHTML = threeDHTML();
  else if (lab) main.innerHTML = labHTML(lab);
  else main.innerHTML = topicHTML(topic);
  document.body.dataset.view = view;
  // one accent per group: the page says which group it belongs to and the
  // stylesheet picks the colour, so nothing shouts in four voices at once
  const LAB_GROUP = {
    '3d': 'nonlinear', 'memory-lab': 'foundations', 'graph-lab': 'nonlinear',
    'race-lab': 'sorting', 'bigo-lab': 'foundations', 'hash-lab': 'linear',
    'break-lab': 'sorting', 'recursion-lab': 'nonlinear', 'avl-lab': 'nonlinear',
    'exam-lab': 'foundations', 'grade-lab': 'searching',
  };
  document.body.dataset.group = view === 'home' ? 'home'
    : (lab ? (LAB_GROUP[view] || 'explore') : (topic ? topic.group : 'home'));
  document.body.classList.toggle('has-hero', view === 'home');

  if (linkData && topic && topic.viz) {
    const res = Viz.parseList(linkData, { algo: topic.viz.algo, target: topic.viz.target });
    if (res.ok) {
      const p = $('[data-viz]', main);
      if (p) {
        p.dataset.jump = String(linkStep || 0);
        p.dataset.linkData = res.values.join(',');
      }
    }
  }
  mountVizs(main);
  wire(main);
  wireData();
  if (typeof Motion !== 'undefined') Motion.flow(main);
  if (view === '3d' && typeof ThreeD !== 'undefined') ThreeD.mount($('#threeHost', main));
  if (lab && typeof Labs !== 'undefined') lab.mount($('#labHost', main));

  $$('#rail a[data-nav]').forEach(a => {
    if (a.dataset.nav === view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  try { localStorage.setItem(LAST_KEY, view); } catch (e) {}
  if (typeof Sound !== 'undefined' && Sound.touched()) Sound.play('nav');
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  const h1 = $('h1', main);
  if (h1) h1.focus({ preventScroll: true });
  closeDrawer();
}

function wire(root) {
  $$('[data-code-tab]', root).forEach(btn => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.code');
      const i = btn.dataset.codeTab;
      $$('[data-code-tab]', box).forEach(b => b.classList.toggle('on', b === btn));
      $$('[data-code-pane]', box).forEach(p => p.classList.toggle('on', p.dataset.codePane === i));
      const file = box.querySelector('.code-file');
      if (file && btn.dataset.title) file.textContent = btn.dataset.title;
    });
  });
  $$('[data-study]', root).forEach(btn => {
    btn.addEventListener('click', () => {
      const on = toggleDone(btn.dataset.study);
      btn.classList.toggle('on', on);
      btn.textContent = on ? 'Studied ✓' : 'Mark as studied';
      renderNav($('#railFilter') ? $('#railFilter').value : '');
      const again = $('[data-study="' + btn.dataset.study + '"]');
      if (again) again.focus();
    });
  });
  $$('[data-copy]', root).forEach(btn => {
    btn.addEventListener('click', async () => {
      const pane = btn.closest('.code').querySelector('.code-pane.on') || btn.closest('.code');
      const code = pane.querySelector('code').innerText;
      try {
        await navigator.clipboard.writeText(code);
        const old = btn.innerHTML;
        btn.innerHTML = 'Copied';
        setTimeout(() => { btn.innerHTML = old; }, 1400);
      } catch (e) {
        const r = document.createRange();
        r.selectNodeContents(pane.querySelector('code'));
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
      }
    });
  });

  $$('[data-export]', root).forEach(btn => {
    btn.addEventListener('click', async () => {
      const k = btn.dataset.export;
      if (k === 'print') return printSheet();
      if (k === 'file') {
        const old = btn.textContent;
        btn.textContent = 'Building the file…';
        try { await downloadSingleFile(); btn.textContent = 'Saved'; }
        catch (e) { btn.textContent = 'Could not build it here'; }
        setTimeout(() => { btn.textContent = old; }, 2200);
        return;
      }
      if (k === 'install') {
        if (window.__datalabInstall) { window.__datalabInstall.prompt(); return; }
        btn.textContent = 'Use your browser menu → Add to home screen';
        setTimeout(() => { btn.textContent = 'Install as an app'; }, 3200);
      }
    });
  });

  $$('[data-reveal]', root).forEach(btn => {
    btn.addEventListener('click', () => {
      const i = btn.dataset.reveal;
      const p = root.querySelector(`[data-answer="${i}"]`);
      if (!p) return;
      const open = !p.hidden;
      p.hidden = open;
      btn.textContent = open ? 'Show answer' : 'Hide answer';
    });
  });
}

/* ---------- drawer ---------- */
function openDrawer() {
  $('#rail').classList.add('open');
  $('#scrim').classList.add('on');
}
function closeDrawer() {
  const r = $('#rail'), s = $('#scrim');
  if (r) r.classList.remove('open');
  if (s) s.classList.remove('on');
}

/* A rightward drag that starts in the first 28px of the screen opens the
   drawer, the same as the menu button, and a leftward drag on the open drawer
   closes it. The edge band is narrow on purpose: the visualiser's own drags
   and the speed sliders all start further in, so the two never compete. Once
   the gesture is clearly horizontal it claims the move, which is what stops
   Chrome's back-swipe from taking it. */
(function edgeSwipe() {
  const EDGE = 28, TRIGGER = 56;
  let sx = 0, sy = 0, tracking = false, claimed = false;
  const rail = () => $('#rail');
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { tracking = false; return; }
    const t = e.touches[0];
    const open = rail() && rail().classList.contains('open');
    if (open) { sx = t.clientX; sy = t.clientY; tracking = true; claimed = false; return; }
    if (t.clientX > EDGE) { tracking = false; return; }
    sx = t.clientX; sy = t.clientY; tracking = true; claimed = false;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!tracking) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (!claimed) {
      if (Math.abs(dx) < 12) return;
      if (Math.abs(dy) > Math.abs(dx)) { tracking = false; return; }
      claimed = true;
    }
    if (e.cancelable) e.preventDefault();
    const open = rail() && rail().classList.contains('open');
    if (!open && dx > TRIGGER) { tracking = false; openDrawer(); }
    else if (open && dx < -TRIGGER) { tracking = false; closeDrawer(); }
  }, { passive: false });
  document.addEventListener('touchend', () => { tracking = false; claimed = false; }, { passive: true });
  document.addEventListener('touchcancel', () => { tracking = false; claimed = false; }, { passive: true });
})();

/* ---------- take it with you ---------- */
function printSheet() { window.print(); }

async function downloadSingleFile() {
  const files = ['styles.css', 'data.js', 'viz.js', 'questions.js', 'three3d.js', 'cppsub.js', 'autograder.js', 'labs.js', 'app.js'];
  const get = async url => (await fetch(url, { cache: 'no-store' })).text();
  let out = await get('index.html');
  for (const f of files) {
    const text = await get(f);
    if (f.endsWith('.css')) {
      out = out.replace(new RegExp('<link rel="stylesheet" href="' + f.replace('.', '\\.') + '[^"]*">'), '<style>\n' + text + '\n</style>');
    } else {
      const safe = text.replace(/<\/script>/gi, '<\\/script>');
      out = out.replace(new RegExp('<script src="' + f.replace('.', '\\.') + '[^"]*"></script>'), '<script>\n' + safe + '\n</script>');
    }
  }
  const blob = new Blob([out], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sorting-shit-offline.html';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ---------- boot ---------- */
const DRIP_COLOURS = ['#ff2d95', '#ffd83d', '#2ae0ff', '#ff7a1a', '#00d47a', '#9b6bff'];

/* --- the shape set: every silhouette is a 12-point polygon so the
   browser can interpolate cleanly between any two of them -------- */
const SHAPES = (() => {
  const pt = (cx, cy, r, deg) => {
    const a = (deg - 90) * Math.PI / 180;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  };
  const poly = (pts) => 'polygon(' + pts.map(p => p.map(v => Math.round(v * 10) / 10 + '%').join(' ')).join(',') + ')';
  // every silhouette is soft: a circle, two blobs, a teardrop and an oval.
  // no spikes, no triangles, nothing that reads as a speck.
  const round = (fn) => { const out = []; for (let i = 0; i < 12; i++) out.push(pt(50, 50, fn(i * 30), i * 30)); return out; };
  const circle = round(() => 50);
  const blobA = round(a => 50 + 7 * Math.sin((a * Math.PI / 180) * 3));
  const blobB = round(a => 48 + 6 * Math.cos((a * Math.PI / 180) * 4));
  const oval = round(a => 50 - 12 * Math.abs(Math.cos((a * Math.PI / 180))));
  // nothing pointed: the teardrop was the last one with a tip, so it is gone
  return [poly(circle), poly(blobA), poly(blobB), poly(oval)];
})();

/* one morph per beat, for every shape at once: they change together,
   each rotating on to a different silhouette so the field stays mixed */
function startShapeBeat() {
  if (window.__shapeTimer) return;
  const beat = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('.drips span').forEach(s => {
      const next = (Number(s.dataset.shape || 0) + 1) % SHAPES.length;
      s.dataset.shape = String(next);
      s.style.clipPath = SHAPES[next];
    });
  };
  window.__shapeTimer = setInterval(beat, 3400);
}

/* --- the wave: one sine curve drives both the colour band's mask
   and the black outline, and both slide by exactly one period so the
   edge actually undulates instead of sitting still ---------------- */
const WAVE = { period: 220, amp: 18, base: 96, height: 150 };

function waveY(x) {
  return WAVE.base + WAVE.amp * Math.sin((x / WAVE.period) * Math.PI * 2);
}

function wavePoints(from, to, step) {
  const pts = [];
  for (let x = from; x <= to; x += step) pts.push([x, waveY(x)]);
  return pts;
}

function paintStrip() {
  const strip = document.querySelector('.page-wave');
  if (!strip) return;
  if (strip) {
    // the group colours, resolved through a probe so var() and color-mix resolve
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;color:var(--accent-group)';
    document.body.appendChild(probe);
    const c1 = getComputedStyle(probe).color;
    probe.style.color = 'var(--accent-group-2)';
    const c2 = getComputedStyle(probe).color;
    probe.remove();
    // colour two is a block whose left edge snakes down the strip and is blurred,
    // so the handover from one colour to the next follows a wave and fades in
    // the handover is a soft diagonal wash rather than a cut: on a strip this
    // thin a wavy boundary just reads as a smudge, so the wave lives in the
    // bottom edge (the mask) and the two colours fade into each other here
    const bandSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 30" preserveAspectRatio="none">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0.3">' +
      '<stop offset="0.28" stop-color="' + c1 + '"/>' +
      '<stop offset="0.74" stop-color="' + c2 + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="400" height="30" fill="url(#g)"/>' +
      '</svg>';
    strip.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(bandSvg) + '")';
    strip.style.backgroundSize = '100% 100%';
    strip.style.backgroundRepeat = 'no-repeat';
  }
}

function paintWave() {
  const band = document.querySelector('.hero-band');
  const edge = document.querySelector('.hero-edge');
  // topic pages have no hero band, so the strip is painted before this bail-out
  paintStrip();
  if (!band || !edge) return;
  const tile = wavePoints(0, WAVE.period, 10);
  const d = 'M0 0 H' + WAVE.period + ' ' +
    tile.slice().reverse().map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' Z';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + WAVE.period + ' ' + WAVE.height +
    '" preserveAspectRatio="none"><path d="' + d + '" fill="#000"/></svg>';
  const uri = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';

  // The outline is a ribbon that follows the wave line, not a filled block:
  // a black band under the hero was hiding the page behind it.
  const thick = 5;
  const top = tile.map(p2 => 'L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1)).join(' ');
  const back = tile.slice().reverse().map(p2 => 'L' + p2[0].toFixed(1) + ' ' + (p2[1] + thick).toFixed(1)).join(' ');
  const ribbonD = 'M' + tile[0][0].toFixed(1) + ' ' + tile[0][1].toFixed(1) + ' ' + top + ' ' + back + ' Z';
  const ribbonSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + WAVE.period + ' ' + WAVE.height +
    '" preserveAspectRatio="none"><path d="' + ribbonD + '" fill="#000"/></svg>';
  const ribbonUri = 'url("data:image/svg+xml,' + encodeURIComponent(ribbonSvg) + '")';
  if (band) {
    band.style.webkitMaskImage = uri;
    band.style.maskImage = uri;
    band.style.webkitMaskSize = WAVE.period + 'px ' + WAVE.height + 'px';
    band.style.maskSize = WAVE.period + 'px ' + WAVE.height + 'px';
    band.style.webkitMaskRepeat = 'repeat-x';
    band.style.maskRepeat = 'repeat-x';
  }
  if (edge) {
    edge.style.webkitMaskImage = ribbonUri;
    edge.style.maskImage = ribbonUri;
    edge.style.webkitMaskSize = WAVE.period + 'px ' + WAVE.height + 'px';
    edge.style.maskSize = WAVE.period + 'px ' + WAVE.height + 'px';
    edge.style.webkitMaskRepeat = 'repeat-x';
    edge.style.maskRepeat = 'repeat-x';
  }
}

/* --- the drops: one translucent physics layer behind the whole page.
   Gravity, gentle hits between the drops themselves, squash and stretch
   on impact, a soft wobble so they read as liquid. They fall the height
   of the window and recycle at the top. Nothing is ever in front of
   content: the canvas sits behind everything. ---------------------- */
const DROPS = { raf: 0, bodies: [], ctx: null, canvas: null, w: 0, h: 0, last: 0, t: 0 };
const DROP_COLOURS = ['#ff2d95', '#2ae0ff', '#ffd83d', '#ff7a1a', '#3ddc84', '#A78BFA'];

function spawnDrop(b, atTop) {
  b.r = 8 + Math.random() * 6;
  b.x = b.r + Math.random() * Math.max(40, (DROPS.w || 360) - b.r * 2);
  b.y = atTop ? -b.r - Math.random() * 120 : -b.r - Math.random() * (DROPS.h || 600) * 0.9;
  b.vx = (Math.random() - 0.5) * 16;
  b.vy = 6 + Math.random() * 14;
  b.sx = 1; b.sy = 1;
  b.phase = Math.random() * 6.28;
  b.a = 0.3 + Math.random() * 0.28;
  b.color = DROP_COLOURS[Math.floor(Math.random() * DROP_COLOURS.length)];
  return b;
}

function sizeDrops() {
  const c = DROPS.canvas;
  if (!c || !DROPS.ctx) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  DROPS.w = window.innerWidth;
  DROPS.h = window.innerHeight;
  c.width = Math.round(DROPS.w * dpr);
  c.height = Math.round(DROPS.h * dpr);
  DROPS.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function startDrops() {
  const c = document.querySelector('.bg-drops');
  if (!c || DROPS.raf) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let ctx = null;
  try { ctx = c.getContext('2d'); } catch (e) { ctx = null; }
  if (!ctx) return;
  DROPS.canvas = c; DROPS.ctx = ctx;
  paintWave();
  sizeDrops();
  const n = window.innerWidth < 700 ? 8 : 11;
  DROPS.bodies = [];
  for (let i = 0; i < n; i++) {
    const b = spawnDrop({}, false);
    b.y = Math.random() * DROPS.h;          // already spread down the page
    DROPS.bodies.push(b);
  }
  window.addEventListener('resize', () => { sizeDrops(); paintWave(); });

  /* The footer credit opens its page through the anchor itself, so a phone
     opens the tab even if the sound is blocked. The sound plays beside the
     navigation, never before it, and only when sound is switched on. */
  const credit = document.querySelector('[data-credit]');
  if (credit) {
    /* the sound is bundled in the file as a data URI: nothing is fetched,
       nothing is hotlinked, and it still plays with the network gone */
    const CLIP = 'data:audio/mpeg;base64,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';
    let clip = null;
    const load = () => {
      if (!clip) { clip = new Audio(CLIP); clip.preload = 'auto'; clip.volume = 0.55; }
      return clip;
    };
    credit.addEventListener('pointerenter', () => { if (Sound.audible()) load(); }, { once: true });
    credit.addEventListener('focus', () => { if (Sound.audible()) load(); }, { once: true });
    credit.addEventListener('click', () => {
      if (!Sound.audible()) return;
      try {
        const a = load();
        a.currentTime = 0;
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    });
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:' && /(^|\.)github\.io$/.test(location.hostname)) {
    // updateViaCache none: the browser must check sw.js against the network, not
    // the HTTP cache, or a fixed build can sit behind an old worker for a day.
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    // A new worker taking over means the files on disk are newer than the ones
    // this page loaded. Reload once, so nobody reads a stale stylesheet.
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      location.reload();
    });
    navigator.serviceWorker.getRegistration().then(reg => { if (reg) reg.update().catch(() => {}); }).catch(() => {});
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__datalabInstall = e; });
  DROPS.last = 0;
  DROPS.raf = requestAnimationFrame(stepDrops);
}

function stopDrops() {
  if (DROPS.raf) cancelAnimationFrame(DROPS.raf);
  DROPS.raf = 0;
  DROPS.bodies = [];
}

function stepDrops(now) {
  if (!DROPS.ctx) return;
  const ctx = DROPS.ctx;
  const dt = DROPS.last ? Math.min(0.032, (now - DROPS.last) / 1000) : 0.016;
  DROPS.last = now;
  DROPS.t += dt;
  const w = DROPS.w, h = DROPS.h, bodies = DROPS.bodies;
  const G = 34;                               // barely pulls: a slow drift
  const TERMINAL = 46;                        // never faster than this

  for (const b of bodies) {
    b.vy += G * dt;
    if (b.vy > TERMINAL) b.vy = TERMINAL;
    b.vx *= 1 - Math.min(0.9, dt * 0.5);      // the drift dies away slowly
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.sx += (1 - b.sx) * Math.min(1, dt * 8);
    b.sy += (1 - b.sy) * Math.min(1, dt * 8);
    if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
    if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
    if (b.y - b.r > h) spawnDrop(b, true);    // off the bottom, back to the top
  }

  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], c = bodies[j];
      let dx = c.x - a.x, dy = c.y - a.y;
      const min = a.r + c.r;
      let d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const ux = dx / d, uy = dy / d;
      const push = (min - d) / 2;
      a.x -= ux * push; a.y -= uy * push;
      c.x += ux * push; c.y += uy * push;
      const va = a.vx * ux + a.vy * uy;
      const vc = c.vx * ux + c.vy * uy;
      if (va - vc <= 0) continue;
      const imp = (va - vc) * 0.6;
      a.vx -= imp * ux; a.vy -= imp * uy;
      c.vx += imp * ux; c.vy += imp * uy;
      a.sx = 1.12; a.sy = 0.9;
      c.sx = 1.12; c.sy = 0.9;
    }
  }

  ctx.clearRect(0, 0, w, h);
  for (const b of bodies) {
    ctx.globalAlpha = b.a;
    drawBlob(ctx, b, DROPS.t);
  }
  ctx.globalAlpha = 1;
  DROPS.raf = requestAnimationFrame(stepDrops);
}

function drawBlob(ctx, b, t) {
  const n = 14;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + 0.15 * Math.sin(3 * a + b.phase + t * 3.1) + 0.06 * Math.sin(5 * a - t * 2);
    const x = b.x + Math.cos(a) * b.r * wob * b.sx;
    const y = b.y + Math.sin(a) * b.r * wob * b.sy;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = b.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0d0b12';
  ctx.stroke();
}

function seedDrips() {
  seedLayer(document.querySelector('.drips'), 6, { fall: [12, 24], drop: [4.5, 8], size: [7, 11] });
}

/* the thin strip under the bar on every page: one shape per element,
   its own fall, sway and silhouette */
function seedLayer(layer, n, opt) {
  if (!layer || layer.children.length) return;
  opt = opt || {};
  const fall = opt.fall || [40, 60];
  const drop = opt.drop || [3, 6];
  const sz = opt.size || [5, 11];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    const size = sz[0] + Math.round(Math.random() * (sz[1] - sz[0]));
    s.style.left = (Math.random() * 97 + 1.5).toFixed(2) + '%';
    s.style.width = size + 'px';
    s.style.height = (size * (1.0 + Math.random() * 0.45)).toFixed(1) + 'px';
    s.style.background = DRIP_COLOURS[i % DRIP_COLOURS.length];
    s.style.setProperty('--fall', Math.round(fall[0] + Math.random() * (fall[1] - fall[0])) + 'px');
    s.style.setProperty('--dur', (drop[0] + Math.random() * (drop[1] - drop[0])).toFixed(2) + 's');
    s.style.setProperty('--delay', (-Math.random() * 8).toFixed(2) + 's');
    s.style.setProperty('--sway', (2.5 + Math.random() * 4.5).toFixed(2) + 'deg');
    s.style.setProperty('--swaydur', (2.2 + Math.random() * 2.6).toFixed(2) + 's');
    s.style.setProperty('--swaydelay', (-Math.random() * 4).toFixed(2) + 's');
    s.dataset.shape = String(i % SHAPES.length);
    s.style.clipPath = SHAPES[i % SHAPES.length];
    layer.appendChild(s);
  }
}



/* The theme change arrives on the site's own wave.
   Two bands of the leaving colour, both shaped like the hero wave, start at the
   switch: one opens upward with a wavy lower edge, one opens downward with a
   wavy upper edge, so the new theme is revealed behind the crest as it passes
   instead of all at once. The theme itself is applied before this runs. */
/* A wavy circle as an SVG path, used for the theme reveal. Both the small
   opening shape and the final one are generated the same way, so the browser
   can interpolate one into the other and the crest keeps its shape as it grows. */
function wavePath(cx, cy, R, amp) {
  const N = 64, LOBES = 8;
  const pt = i => {
    const a = (Math.PI * 2 * i) / N;
    // two harmonics so the crest curls unevenly instead of reading as a gear
    const r = R + amp * Math.sin(LOBES * a + 0.6) + amp * 0.38 * Math.sin(3 * a + 1.9);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  let p0 = pt(0);
  let d = 'M ' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' ';
  for (let i = 1; i <= N; i++) {
    const a = pt(i - 1), b = pt(i % N);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    d += 'Q ' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ';
  }
  return 'path("' + d + 'Z")';
}

/* Fallback for browsers without view transitions: two filter layers, one
   inverting the page and one growing out of the switch that cancels it. */
function themeWave(rect) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cx = Math.round(rect.left + rect.width / 2);
  const cy = Math.round(rect.top + rect.height / 2);
  const base = document.createElement('div');
  const hole = document.createElement('div');
  base.className = 'theme-wave';
  hole.className = 'theme-wave hole';
  hole.style.setProperty('--bx', cx + 'px');
  hole.style.setProperty('--by', cy + 'px');
  base.setAttribute('aria-hidden', 'true');
  hole.setAttribute('aria-hidden', 'true');
  document.body.appendChild(base);
  document.body.appendChild(hole);
  setTimeout(() => { base.remove(); hole.remove(); }, 2200);
}

function boot() {
  initTheme();
  renderNav('');
  route();

  window.addEventListener('hashchange', route);

  /* Theme switch, two clocks.
     The idea is the one the reel calls ease without / ease within: the large
     surfaces cross over on a slow ease-out, while the borders, the accent and
     the type switch on a quick ease-in-out, so the page changes colour without
     everything arriving at once. Falls back to an instant swap when the browser
     prefers reduced motion. */
  /* One switch for every sound on the site. It shows the switch, not the
     system setting: when the system asks for reduced motion the site is silent
     anyway, and the icon says so. */
  const soundBtn = $('#soundBtn');
  const applySound = () => {
    if (!soundBtn || typeof Sound === 'undefined') return;
    const on = Sound.isOn();
    const silent = Sound.reduced();
    soundBtn.innerHTML = on && !silent ? ICON.soundOn : ICON.soundOff;
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.setAttribute('aria-label', silent ? 'Sound is off: your system asks for reduced motion' : (on ? 'Sound on' : 'Sound off'));
    soundBtn.title = silent ? 'Sound is off while your system asks for reduced motion' : (on ? 'Sound on' : 'Sound off');
    soundBtn.classList.toggle('muted', !on || silent);
  };
  if (soundBtn) soundBtn.addEventListener('click', () => { Sound.toggle(); applySound(); });
  applySound();
  // the system setting can change while the page is open
  if (window.matchMedia) {
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', applySound);
    else if (mqReduce.addListener) mqReduce.addListener(applySound);
  }

  $('#themeBtn').addEventListener('click', () => {
    const root = document.documentElement;
    const now = root.getAttribute('data-theme');
    const next = now === 'light' ? 'dark' : 'light';
    if (typeof Sound !== 'undefined') Sound.play('theme');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const btn = $('#themeBtn').getBoundingClientRect();
    if (reduced) { applyTheme(next); return; }
    const cx = Math.round(btn.left + btn.width / 2);
    const cy = Math.round(btn.top + btn.height / 2);
    // the wash overlay is only for the fallback path: inside a view transition
    // it would be baked into the incoming snapshot and flick off at the end
    root.classList.add(document.startViewTransition ? 'theme-no-trans' : 'theme-swap');
    root.style.setProperty('--swap-x', cx + 'px');
    root.style.setProperty('--swap-y', cy + 'px');
    if (document.startViewTransition) {
      // the browser snapshots the page before and after, and the new one is
      // revealed through a growing wavy edge: real colours, no filter, no flash
      const reach = Math.hypot(window.innerWidth, window.innerHeight);
      // the crest keeps its curl the whole way, and the final circle is pushed
      // past every corner so the sweep ends off-screen instead of snapping
      const far = reach * 1.35;
      root.style.setProperty('--wave-from', wavePath(cx, cy, 16, 7));
      root.style.setProperty('--wave-to', wavePath(cx, cy, far, far * 0.085));
      const vt = document.startViewTransition(() => applyTheme(next));
      if (vt && vt.finished) vt.finished.then(() => root.classList.remove('theme-swap'));
    } else {
      applyTheme(next);
      themeWave(btn);
    }
    setTimeout(() => { root.classList.remove('theme-swap'); root.classList.remove('theme-no-trans'); }, 2200);
  });

  const menuBtn = $('#menuBtn');
  if (menuBtn) menuBtn.addEventListener('click', () => {
    const open = $('#rail').classList.contains('open');
    open ? closeDrawer() : openDrawer();
  });
  const scrim = $('#scrim');
  if (scrim) scrim.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowRight' && e.altKey) step(1);
    if (e.key === 'ArrowLeft' && e.altKey) step(-1);
    if (e.key === 'ArrowRight' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.closest('button, a, [role="button"]')) step(1);
    if (e.key === 'ArrowLeft' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.closest('button, a, [role="button"]')) step(-1);
    if (e.key === 'Escape') closeDrawer();
  });
}

function step(dir) {
  const i = ORDER.indexOf(current);
  const next = ORDER[i + dir];
  if (next) location.hash = '#/' + next;
}

document.addEventListener('DOMContentLoaded', boot);
