/* ============================================================
   DataLab · app shell
   Router, navigation, rendering. Views are built from data.js.
   ============================================================ */

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

const THEME_KEY = 'datalab-theme';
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

function highlight(src) {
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
  const match = t => !q || t.label.toLowerCase().includes(q) || t.title.replace(/<[^>]+>/g, '').toLowerCase().includes(q) || (t.kicker || '').toLowerCase().includes(q);

  const homeLink = `<div class="rail-group"><a href="#/home" data-nav="home" style="--c:#6366f1"><span class="dot" style="--c:#6366f1"></span>Overview</a></div>`;

  const groups = GROUPS.map(g => {
    const items = TOPICS.filter(t => t.group === g.id && match(t));
    if (!items.length) return '';
    return `<div class="rail-group"><h2>${g.label}</h2>${items.map(t => `
      <a href="#/${t.id}" data-nav="${t.id}" style="--c:${g.color}">
        <span class="dot" style="--c:${g.color}"></span>${t.label}
      </a>`).join('')}</div>`;
  }).join('');

  const empty = (!groups && q) ? '<div class="rail-empty">No topic matches that.</div>' : '';
  rail.innerHTML = `
    <div class="rail-search">
      ${ICON.search}
      <input id="railFilter" type="search" placeholder="Filter topics" aria-label="Filter topics" value="${q ? esc(q) : ''}">
    </div>
    ${homeLink}${groups}${empty}`;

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
  return `
  <div class="panel viz" data-viz="${topic.viz.algo}">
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
  </div>`;
}

function mountVizs(root) {
  $$('[data-viz]', root).forEach(panel => {
    const id = panel.dataset.viz;
    const topic = TOPICS.find(t => t.viz && t.viz.algo === id);
    if (!topic) return;
    const frames = Viz.framesFor(topic.viz);
    const stage = $('[data-stage]', panel);
    const bar = $('.viz-bar', panel);
    const stats = $('[data-stats]', panel);
    const player = Viz.Player(stage, bar, stats, frames, topic.viz.type);
    player.paint();
    $('[data-v="play"]', panel).addEventListener('click', () => player.play());
    $('[data-v="prev"]', panel).addEventListener('click', () => player.prev());
    $('[data-v="next"]', panel).addEventListener('click', () => player.next());
    $('[data-v="reset"]', panel).addEventListener('click', () => player.reset());
    const sp = $('[data-speed]', panel);
    if (sp) sp.addEventListener('input', e => player.setSpeed(1300 - Number(e.target.value)));
    panel._player = player;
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
  return `<div class="code">
    <div class="code-head"><span>${code.title}</span><button class="btn sm" data-copy>${ICON.copy}Copy</button></div>
    <pre><code>${highlight(code.src)}</code></pre>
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
  <article style="--accent:${g.color};--accent-2:${g.color}">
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
    ${pagerHTML(topic)}
  </article>`;
}

/* ---------- home ---------- */
function homeHTML() {
  const tiles = GROUPS.filter(g => g.id !== 'reference').map(g => {
    const items = TOPICS.filter(t => t.group === g.id);
    return items.map(t => `
      <a class="tile" href="#/${t.id}" style="--c:${g.color}">
        <div class="tile-k">${g.label}</div>
        <div class="tile-t">${t.label}</div>
        <div class="tile-d">${(t.chips && t.chips[0]) || ''}</div>
      </a>`).join('');
  }).join('');

  const refs = TOPICS.filter(t => t.group === 'reference').map(t => `
    <a class="tile" href="#/${t.id}" style="--c:${GROUPS[6].color}">
      <div class="tile-k">Reference</div>
      <div class="tile-t">${t.label}</div>
      <div class="tile-d">${(t.chips && t.chips[0]) || ''}</div>
    </a>`).join('');

  return `
  <div style="--accent:var(--brand);--accent-2:var(--brand-2)">
    <section class="hero">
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
  const view = topic ? topic.id : 'home';
  current = view;
  const main = $('#view');

  if (view === 'home') main.innerHTML = homeHTML();
  else main.innerHTML = topicHTML(topic);

  mountVizs(main);
  wire(main);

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
  $$('[data-copy]', root).forEach(btn => {
    btn.addEventListener('click', async () => {
      const code = btn.closest('.code').querySelector('code').innerText;
      try {
        await navigator.clipboard.writeText(code);
        const old = btn.innerHTML;
        btn.innerHTML = 'Copied';
        setTimeout(() => { btn.innerHTML = old; }, 1400);
      } catch (e) {
        const r = document.createRange();
        r.selectNodeContents(btn.closest('.code').querySelector('code'));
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
function boot() {
  initTheme();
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
    if (e.key === 'Escape') closeDrawer();
  });
}

function step(dir) {
  const i = ORDER.indexOf(current);
  const next = ORDER[i + dir];
  if (next) location.hash = '#/' + next;
}

document.addEventListener('DOMContentLoaded', boot);
