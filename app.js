/* ============================================================
   DataLab · app shell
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
  if (lang === 'py') {
    return esc(src)
      .replace(/(#[^\n]*)/g, '<span class="c">$1</span>')
      .replace(/('[^'\n]*'|"[^"\n]*")/g, '<span class="s">$1</span>')
      .replace(/\b(\d+)\b/g, '<span class="n">$1</span>')
      .replace(new RegExp('\\b(' + PY_TYPES.join('|') + ')\\b', 'g'), '<span class="t">$1</span>')
      .replace(new RegExp('\\b(' + PY_KEYWORDS.join('|') + ')\\b', 'g'), '<span class="k">$1</span>');
  }
  if (lang === 'pseudo') {
    return esc(src)
      .replace(/(\/\/[^\n]*)/g, '<span class="c">$1</span>')
      .replace(new RegExp('\\b(' + ['if', 'else', 'for', 'while', 'return', 'end', 'repeat', 'until', 'each', 'in', 'do', 'then', 'and', 'or', 'not'].join('|') + ')\\b', 'g'), '<span class="k">$1</span>');
  }
  return esc(src)
    .replace(/(\/\/[^\n]*)/g, '<span class="c">$1</span>')
    .replace(/(&quot;|")([^"\n]*)\1/g, '<span class="s">$1$2$1</span>')
    .replace(/\b(\d+)\b/g, '<span class="n">$1</span>')
    .replace(new RegExp('\\b(' + TYPES.join('|') + ')\\b', 'g'), '<span class="t">$1</span>')
    .replace(new RegExp('\\b(' + KEYWORDS.join('|') + ')\\b', 'g'), '<span class="k">$1</span>');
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
  const homeLink = `<div class="rail-group"><a href="#/home" data-nav="home" style="--c:#4f46e5;--c-on:#FFF6E8"><span class="dot" style="--c:#4f46e5"></span>Overview</a></div>`;
  const exploreLink = `<div class="rail-group"><h2>Explore</h2><a href="#/3d" data-nav="3d" style="--c:#8b5cf6;--c-on:#FFF6E8"><span class="dot" style="--c:#8b5cf6"></span>3D explorer</a></div>`;

  const groups = GROUPS.map(g => {
    const items = TOPICS.filter(t => t.group === g.id && match(t));
    if (!items.length) return '';
    return `<div class="rail-group"><h2>${g.label}</h2>${items.map(t => `
      <a href="#/${t.id}" data-nav="${t.id}" class="${done.indexOf(t.id) !== -1 ? 'done' : ''}" style="--c:${g.color};--c-on:${g.on}">
        <span class="dot" style="--c:${g.color}"></span>${t.label}${done.indexOf(t.id) !== -1 ? '<span class="tick" aria-label="studied">✓</span>' : ''}
      </a>`).join('')}</div>`;
  }).join('');

  const empty = (!groups && q) ? '<div class="rail-empty">No topic matches that.</div>' : '';
  rail.innerHTML = `
    <div class="rail-search">
      ${ICON.search}
      <input id="railFilter" type="search" placeholder="Filter topics" aria-label="Filter topics" value="${q ? esc(q) : ''}">
    </div>
    ${progress}${homeLink}${exploreLink}${groups}${empty}`;

  const input = $('#railFilter');
  if (input) {
    input.addEventListener('input', e => {
      const v = e.target.value;
      renderNav(v);
      const again = $('#railFilter');
      if (again) { again.focus(); again.setSelectionRange(v.length, v.length); }
    });
  }
}

/* ---------- view builders ---------- */
function groupOf(topic) { return GROUPS.find(g => g.id === topic.group) || GROUPS[0]; }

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
        <label class="speed">speed
          <input type="range" min="180" max="1200" step="60" value="700" data-speed>
        </label>
      </div>
    </div>
    <div class="viz-stage" data-stage></div>
    <div class="stat-row" data-stats></div>
    <div class="viz-bar">
      <button class="btn sm" data-v="prev" aria-label="Previous step">${Viz.ICON.prev}</button>
      <button class="btn sm primary" data-v="play">${Viz.ICON.play}Play</button>
      <button class="btn sm" data-v="next" aria-label="Next step">${Viz.ICON.next}</button>
      <button class="btn sm" data-v="reset" aria-label="Reset">${Viz.ICON.reset}</button>
      <div class="viz-caption"></div>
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

    const build = viz => {
      if (panel._player) panel._player.destroy();
      const frames = Viz.framesFor(viz);
      const player = Viz.Player(stage, bar, stats, frames, viz.type);
      player.setSpeed(speed);
      player.paint();
      panel._frames = frames;
      panel._player = player;
    };
    build(topic.viz);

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
        build(Object.assign({}, topic.viz, { input: res.values, target: res.target }));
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

/* ---------- 3D explorer ---------- */
function threeDHTML() {
  return `
  <article style="--accent:#8b5cf6;--accent-2:#00d9ff;--accent-on:#FFF6E8">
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
        <div class="panel-title">Fly the tree</div>
        <div class="panel-sub">drag to orbit · scroll or pinch to zoom · W A S D or arrows to fly · [ ] to jump nodes</div>
      </div>
      <div id="threeHost" class="three-host"></div>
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
  const tiles = GROUPS.filter(g => g.id !== 'reference').map(g => {
    const items = TOPICS.filter(t => t.group === g.id);
    return items.map(t => `
      <a class="tile" href="#/${t.id}" style="--c:${g.color};--c-on:${g.on}">
        <div class="tile-k">${g.label}</div>
        <div class="tile-t">${t.label}</div>
        <div class="tile-d">${(t.chips && t.chips[0]) || ''}</div>
      </a>`).join('');
  }).join('');

  const refs = TOPICS.filter(t => t.group === 'reference').map(t => `
    <a class="tile" href="#/${t.id}" style="--c:${GROUPS[6].color};--c-on:${GROUPS[6].on}">
      <div class="tile-k">Reference</div>
      <div class="tile-t">${t.label}</div>
      <div class="tile-d">${(t.chips && t.chips[0]) || ''}</div>
    </a>`).join('');

  return `
  <div style="--accent:var(--brand);--accent-2:var(--brand-2)">
    <section class="hero">
      <div class="hero-edge" aria-hidden="true"></div>
      <div class="hero-band" aria-hidden="true"></div>
      <div class="hero-tag"><i></i>Built for CF216 · Data Structures</div>
      <h1 tabindex="-1">Every structure,<br><em>step by step</em>.</h1>
      <p>Arrays, pointers, Big-O, searching, five sorts, linked lists, stacks, queues, hash tables, trees and graphs. Each one animates, each one shows the C++ and the cost, and none of it needs an account.</p>
      <div class="hero-actions">
        <a class="btn primary" href="#/foundations">Start at the beginning</a>
        <a class="btn" href="#/cheat">Complexity cheat sheet</a>
      </div>
    </section>

    <div class="section-label">The course, in order</div>
    <div class="tiles">${tiles}</div>

    <div class="section-label">Reference</div>
    <div class="tiles">${refs}</div>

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
  </div>`;
}

/* ---------- router ---------- */
let current = 'home';

function route() {
  const id = (location.hash.replace(/^#\/?/, '') || 'home').trim();
  const topic = TOPICS.find(t => t.id === id);
  const view = id === '3d' ? '3d' : (topic ? topic.id : 'home');
  current = view;
  const main = $('#view');
  if (typeof ThreeD !== 'undefined' && ThreeD.stop) ThreeD.stop();

  if (view === 'home') main.innerHTML = homeHTML();
  else if (view === '3d') main.innerHTML = threeDHTML();
  else main.innerHTML = topicHTML(topic);
  document.body.dataset.view = view;
  document.body.classList.toggle('has-hero', view === 'home');
  if (view === 'home') { paintWave(); requestAnimationFrame(paintWave); }

  mountVizs(main);
  wire(main);
  if (view === '3d' && typeof ThreeD !== 'undefined') ThreeD.mount($('#threeHost', main));

  $$('#rail a[data-nav]').forEach(a => {
    if (a.dataset.nav === view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  try { localStorage.setItem(LAST_KEY, view); } catch (e) {}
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

function paintWave() {
  const band = document.querySelector('.hero-band');
  const edge = document.querySelector('.hero-edge');
  if (!band || !edge) return;
  const tile = wavePoints(0, WAVE.period, 10);
  const d = 'M0 0 H' + WAVE.period + ' ' +
    tile.slice().reverse().map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' Z';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + WAVE.period + ' ' + WAVE.height +
    '" preserveAspectRatio="none"><path d="' + d + '" fill="#000"/></svg>';
  const uri = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  [band, edge].forEach(el => {
    el.style.webkitMaskImage = uri;
    el.style.maskImage = uri;
    el.style.webkitMaskSize = WAVE.period + 'px ' + WAVE.height + 'px';
    el.style.maskSize = WAVE.period + 'px ' + WAVE.height + 'px';
    el.style.webkitMaskRepeat = 'repeat-x';
    el.style.maskRepeat = 'repeat-x';
  });
}

/* --- the drops: one translucent physics layer behind the whole page.
   Gravity, gentle hits between the drops themselves, squash and stretch
   on impact, a soft wobble so they read as liquid. They fall the height
   of the window and recycle at the top. Nothing is ever in front of
   content: the canvas sits behind everything. ---------------------- */
const DROPS = { raf: 0, bodies: [], ctx: null, canvas: null, w: 0, h: 0, last: 0, t: 0 };
const DROP_COLOURS = ['#ff2d95', '#2ae0ff', '#ffd83d', '#ff7a1a', '#3ddc84', '#8b5cf6'];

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



function boot() {
  initTheme();
  seedDrips();
  startShapeBeat();
  startDrops();
  renderNav('');
  route();

  window.addEventListener('hashchange', route);

  $('#themeBtn').addEventListener('click', () => {
    const now = document.documentElement.getAttribute('data-theme');
    applyTheme(now === 'light' ? 'dark' : 'light');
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
