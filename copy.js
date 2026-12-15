/* copy.js · the home page, rewritten
   Loaded after app.js. It replaces homeHTML, so the router, the rail, the
   topics and the visualisers stay exactly as they are. Nothing here is a
   claim about the course; it is the same material, said plainly. */
(function () {
  if (typeof TOPICS === 'undefined' || typeof GROUPS === 'undefined') return;

  var rows = function (items) {
    return items.map(function (t) {
      return '<a class="tile" href="#/' + t.id + '">' +
        '<div class="tile-t">' + t.label + '</div>' +
        '<div class="tile-d">' + ((t.chips && t.chips[0]) || '') + '</div>' +
        '</a>';
    }).join('');
  };

  window.homeHTML = function () {
    var groups = GROUPS.filter(function (g) { return g.id !== 'reference'; }).map(function (g) {
      var items = TOPICS.filter(function (t) { return t.group === g.id; });
      if (!items.length) return '';
      return '<div class="tile-group">' + g.label + '</div><div class="tiles">' + rows(items) + '</div>';
    }).join('');

    var refs = TOPICS.filter(function (t) { return t.group === 'reference'; });
    var refBlock = refs.length
      ? '<div class="tile-group">Reference</div><div class="tiles">' + rows(refs) + '</div>'
      : '';

    var data = (typeof dataPanelHTML === 'function') ? dataPanelHTML() : '';

    return '' +
'<div style="--accent:var(--brand);--accent-2:var(--brand-2)">' +
  '<section class="hero">' +
    '<div class="hero-tag">20 topics \u00b7 the C++ and the cost for each</div>' +
    '<h1 tabindex="-1">Data structures,<br><em>in the order it is taught</em>.</h1>' +
    '<p>Arrays and pointers, Big-O, linear and binary search, five sorts, linked lists, stacks, queues, hash tables, trees and graphs. Every topic has the idea in plain words, a step-through you can play, the C++ you are expected to write, and the complexity you are expected to state.</p>' +
    '<div class="hero-actions">' +
      '<a class="btn primary" href="#/foundations">Start at topic 01</a>' +
      '<a class="btn" href="#/cheat">Complexity cheat sheet</a>' +
    '</div>' +
  '</section>' +
  groups + refBlock +
  '<div class="section-label">How to use it</div>' +
  '<div class="blocks">' +
    '<div class="block"><h3>Read, then press play</h3><p>Every topic opens with the idea in plain language. Under it there is a step-through: press play, or step forward one frame at a time, and the caption tells you what the algorithm just did. Slow it down if a partition or a merge goes past too fast.</p></div>' +
    '<div class="block"><h3>Then read the code</h3><p>The C++ is the version you can write in an exam or a lab: no clever library shortcuts, the same loops you will trace on paper. The table under it gives the complexity you are expected to state.</p></div>' +
    '<div class="block"><h3>Then answer the questions</h3><p>The practice page has the kind of question that turns up on revision sheets: pick the structure, trace the code, state the cost. Answer before you open the answer, or it does not count.</p></div>' +
  '</div>' +
  '<div class="section-label">Take it with you</div>' +
  '<div class="takeaway">' +
    '<button class="btn" data-export="print">Print / save as PDF</button>' +
    '<button class="btn primary" data-export="file">Download one offline file</button>' +
    '<button class="btn" data-export="install">Install as an app</button>' +
    '<p class="takeaway-note">The offline file is a single HTML page with the CSS and the code inside it, so it opens with no network and no server. Installing adds sorting shit to your home screen and caches it for offline use.</p>' +
  '</div>' +
  '<div class="section-label">Your data</div>' + data +
'</div>';
  };
})();
