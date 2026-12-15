/* ============================================================
   sorting shit · autograder
   Three languages, one harness, real problems.

   JavaScript runs in a worker. Python runs in a worker on real
   CPython compiled to WebAssembly, loaded only when Python is
   picked. C++ runs in a worker on the subset interpreter in
   cppsub.js, which refuses anything outside the subset instead of
   guessing at it.

   Grading is three separate lines, because they answer three
   different questions: did it produce the right answers, did it
   stay inside the budget on a large input, and did the approach
   fit the problem. The intended approach and its cost are shown
   after you submit, never before.
   ============================================================ */
const AutoGrade = (function () {

  /* ---------- problems ---------- */
  const PROBLEMS = [
    {
      id: 'seen',
      title: 'A stream of a million IDs',
      brief: 'You are given n IDs, one per line. For each one, print NEW if it has not appeared earlier in the stream, and DUP if it has. The first line of input is n.',
      budgetMs: 1200,
      approach: { name: 'a hash set', re: /new\s+Set\(|\bSet\(|unordered_set|\bset\(|seen\s*=\s*\{/i,
        why: 'Keep the IDs you have already seen in a hash set and test each new one in O(1). Scanning a list you keep is O(n) per ID, which is O(n squared) overall and blows the budget on a million.' },
      complexity: 'O(n) time, O(n) space. The obvious answer, a list you scan, is O(n squared) time and fails the budget.',
      cases: [
        { input: '5\n10\n20\n10\n30\n20\n', out: 'NEW\nNEW\nDUP\nNEW\nDUP' },
        { input: '1\n7\n', out: 'NEW' },
        { input: '3\n1\n1\n1\n', out: 'NEW\nDUP\nDUP' },
      ],
      big: { n: 120000, gen: n => { const ids = []; let s = 7; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) % 2147483648; ids.push(s % 50000); } return n + '\n' + ids.join('\n') + '\n'; },
        expect: 'computed' },
      starter: {
        js: '// read every line of input, print one line per ID\nconst data = readAll().trim().split(/\\s+/);\nconst n = Number(data[0]);\nconst seen = new Set();\nlet out = [];\nfor (let i = 0; i < n; i++) {\n  const id = data[i + 1];\n  if (seen.has(id)) out.push("DUP");\n  else { seen.add(id); out.push("NEW"); }\n}\nprint(out.join("\\n"));\n',
        py: 'import sys\n\ndata = sys.stdin.read().split()\nn = int(data[0])\nseen = set()\nout = []\nfor i in range(n):\n    v = data[i + 1]\n    if v in seen:\n        out.append("DUP")\n    else:\n        seen.add(v)\n        out.append("NEW")\nprint("\\n".join(out))\n',
        cpp: 'int main() {\n    int n;\n    cin >> n;\n    // this subset has no hash set, so keep the IDs in an array\n    // and scan it: correct, but O(n squared)\n    int seen[200000];\n    int count = 0;\n    for (int i = 0; i < n; i = i + 1) {\n        int v;\n        cin >> v;\n        int dup = 0;\n        for (int j = 0; j < count; j = j + 1) if (seen[j] == v) dup = 1;\n        if (dup) cout << "DUP" << endl;\n        else { seen[count] = v; count = count + 1; cout << "NEW" << endl; }\n    }\n    return 0;\n}\n',
      },
    },
    {
      id: 'top10',
      title: 'Keep the top ten scores',
      brief: 'Scores arrive one per line. After each score, print the tenth best score so far, or -1 if fewer than ten scores have arrived. The first line of input is n.',
      budgetMs: 1200,
      approach: { name: 'a bounded structure of ten', re: /heap|heapq|priority_queue|\[\s*10\s*\]|length\s*>\s*10|len\(top\)/i,
        why: 'Keep only ten values in a min-heap: the smallest of the ten sits on top, so each new score is one comparison and at most one O(log 10) replacement. Re-sorting everything on every score is O(n log n) per line.' },
      complexity: 'O(n log 10) = O(n) time, O(1) extra space. Re-sorting the whole list each time is O(n squared log n) and fails the budget.',
      cases: [
        { input: '11\n5\n3\n9\n1\n7\n2\n8\n4\n6\n10\n12\n', out: '-1\n-1\n-1\n-1\n-1\n-1\n-1\n-1\n-1\n1\n2' },
        { input: '10\n1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n', out: '-1\n-1\n-1\n-1\n-1\n-1\n-1\n-1\n-1\n1' },
      ],
      big: { n: 60000, gen: n => { const a = []; let s = 11; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) % 2147483648; a.push(s % 100000); } return n + '\n' + a.join('\n') + '\n'; }, expect: 'computed' },
      starter: {
        js: 'const data = readAll().trim().split(/\\s+/);\nconst n = Number(data[0]);\nconst top = [];\nconst out = [];\nfor (let i = 0; i < n; i++) {\n  top.push(Number(data[i + 1]));\n  top.sort((a, b) => a - b);\n  if (top.length > 10) top.shift();\n  out.push(top.length < 10 ? -1 : top[0]);\n}\nprint(out.join("\\n"));\n',
        py: 'import sys\n\ndata = sys.stdin.read().split()\nn = int(data[0])\ntop = []\nout = []\nfor i in range(n):\n    top.append(int(data[i + 1]))\n    top.sort()\n    if len(top) > 10:\n        top.pop(0)\n    out.append(-1 if len(top) < 10 else top[0])\nprint("\\n".join(str(x) for x in out))\n',
        cpp: 'int main() {\n    int n;\n    cin >> n;\n    int top[10];\n    int count = 0;\n    for (int i = 0; i < n; i = i + 1) {\n        int v;\n        cin >> v;\n        if (count < 10) { top[count] = v; count = count + 1; }\n        else {\n            int smallest = 0;\n            for (int j = 1; j < 10; j = j + 1) if (top[j] < top[smallest]) smallest = j;\n            if (v > top[smallest]) top[smallest] = v;\n        }\n        if (count < 10) cout << -1 << endl;\n        else {\n            int smallest = 0;\n            for (int j = 1; j < 10; j = j + 1) if (top[j] < top[smallest]) smallest = j;\n            cout << top[smallest] << endl;\n        }\n    }\n    return 0;\n}\n',
      },
    },
    {
      id: 'ranges',
      title: 'Ten thousand range sums',
      brief: 'The first line holds n and q. The second line holds n integers. Then q lines each hold L and R. For each query print the sum of the elements from index L to index R inclusive, 0-based.',
      budgetMs: 1200,
      approach: { name: 'prefix sums', re: /pre|prefix|cum|running|acc/i,
        why: 'Build one prefix array in O(n), then every query is prefix[R] - prefix[L-1] in O(1). Adding up the range per query is O(n) each, which is O(n times q) and fails the budget.' },
      complexity: 'O(n + q) time, O(n) space. Adding the range per query is O(n times q).',
      cases: [
        { input: '5 2\n2 4 6 8 10\n0 2\n1 3\n', out: '12\n18' },
        { input: '1 1\n7\n0 0\n', out: '7' },
      ],
      big: { n: 40000, gen: n => { const a = []; let s = 3; for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) % 2147483648; a.push(s % 1000); } const q = 20000; let out = n + ' ' + q + '\n' + a.join(' ') + '\n'; for (let i = 0; i < q; i++) { const L = (i * 7) % n; const R = Math.min(n - 1, L + (i % 500)); out += L + ' ' + R + '\n'; } return out; }, expect: 'computed' },
      starter: {
        js: 'const data = readAll().trim().split(/\\s+/);\nlet p = 0;\nconst n = Number(data[p++]), q = Number(data[p++]);\nconst pre = [0];\nfor (let i = 0; i < n; i++) pre.push(pre[i] + Number(data[p++]));\nconst out = [];\nfor (let i = 0; i < q; i++) {\n  const L = Number(data[p++]), R = Number(data[p++]);\n  out.push(pre[R + 1] - pre[L]);\n}\nprint(out.join("\\n"));\n',
        py: 'import sys\n\ndata = sys.stdin.read().split()\np = 0\nn = int(data[p]); p += 1\nq = int(data[p]); p += 1\npre = [0] * (n + 1)\nfor i in range(n):\n    pre[i + 1] = pre[i] + int(data[p]); p += 1\nout = []\nfor _ in range(q):\n    L = int(data[p]); p += 1\n    R = int(data[p]); p += 1\n    out.append(pre[R + 1] - pre[L])\nprint("\\n".join(str(x) for x in out))\n',
        cpp: 'int main() {\n    int n, q;\n    cin >> n >> q;\n    int pre[40001];\n    pre[0] = 0;\n    for (int i = 0; i < n; i = i + 1) {\n        int v;\n        cin >> v;\n        pre[i + 1] = pre[i] + v;\n    }\n    for (int i = 0; i < q; i = i + 1) {\n        int L, R;\n        cin >> L >> R;\n        cout << pre[R + 1] - pre[L] << endl;\n    }\n    return 0;\n}\n',
      },
    },
    {
      id: 'brackets',
      title: 'Balanced brackets at scale',
      brief: 'One line holds a string of the characters ( ) [ ] { }. Print OK if every bracket is closed in the right order, or NO if not.',
      budgetMs: 1200,
      approach: { name: 'a stack', re: /push|pop|stack|append\(|st\[top\]|top\s*[-+]=/i,
        why: 'Push every opening bracket, pop and match on every closing one. A stack is the only structure that gets nesting right, and it is one pass.' },
      complexity: 'O(n) time, O(n) space in the worst case (all openings).',
      cases: [
        { input: '(())\n', out: 'OK' },
        { input: '([)]\n', out: 'NO' },
        { input: '{{\n', out: 'NO' },
        { input: '\n', out: 'OK' },
      ],
      big: { n: 60000, gen: n => { let s = ''; for (let i = 0; i < n; i++) s += i % 2 === 0 ? '(' : ')'; return s + '\n'; }, expect: 'computed' },
      starter: {
        js: 'const s = readAll().trim();\nconst open = "([{";\nconst close = ")]}";\nconst st = [];\nlet ok = true;\nfor (const ch of s) {\n  if (open.includes(ch)) st.push(ch);\n  else if (close.includes(ch)) {\n    if (st.pop() !== open[close.indexOf(ch)]) { ok = false; break; }\n  }\n}\nprint(ok && st.length === 0 ? "OK" : "NO");\n',
        py: 'import sys\n\ns = sys.stdin.read().strip()\nopen_ = "([{"\nclose = ")]}"\nst = []\nok = True\nfor ch in s:\n    if ch in open_:\n        st.append(ch)\n    elif ch in close:\n        if not st or st.pop() != open_[close.index(ch)]:\n            ok = False\n            break\nprint("OK" if ok and not st else "NO")\n',
        cpp: 'int main() {\n    string s;\n    cin >> s;\n    char st[200000];\n    int top = -1;\n    int ok = 1;\n    for (int i = 0; i < s.length(); i = i + 1) {\n        char c = s[i];\n        if (c == \'(\' || c == \'[\' || c == \'{\') { top = top + 1; st[top] = c; }\n        else {\n            if (top < 0) { ok = 0; break; }\n            char o = st[top]; top = top - 1;\n            if (c == \')\' && o != \'(\') ok = 0;\n            if (c == \']\' && o != \'[\') ok = 0;\n            if (c == \'}\' && o != \'{\') ok = 0;\n            if (ok == 0) break;\n        }\n    }\n    if (top != -1) ok = 0;\n    cout << (ok ? "OK" : "NO") << endl;\n    return 0;\n}\n',
      },
    },
    {
      id: 'merge',
      title: 'Merge two sorted lists without re-sorting',
      brief: 'The first line holds n and m. The second line holds n sorted integers. The third line holds m sorted integers. Print the merged list in one line, separated by spaces.',
      budgetMs: 1200,
      approach: { name: 'a two-pointer merge', re: /while|i\s*\+\+|j\s*\+\+/i,
        why: 'Walk both lists with one index each and take the smaller front value: O(n + m). Concatenating and sorting is O((n+m) log(n+m)) and does work you were handed for free.' },
      complexity: 'O(n + m) time, O(n + m) output. Concatenate and sort is O((n+m) log(n+m)).',
      cases: [
        { input: '3 3\n1 4 9\n2 3 10\n', out: '1 2 3 4 9 10' },
        { input: '1 2\n5\n1 6\n', out: '1 5 6' },
      ],
      big: { n: 40000, gen: n => { let a = [], b = []; for (let i = 0; i < n; i++) { a.push(i * 2); b.push(i * 2 + 1); } return n + ' ' + n + '\n' + a.join(' ') + '\n' + b.join(' ') + '\n'; }, expect: 'computed' },
      starter: {
        js: 'const d = readAll().trim().split(/\\s+/);\nlet p = 0;\nconst n = +d[p++], m = +d[p++];\nconst A = d.slice(p, p + n).map(Number); p += n;\nconst B = d.slice(p, p + m).map(Number);\nlet i = 0, j = 0; const out = [];\nwhile (i < n && j < m) out.push(A[i] <= B[j] ? A[i++] : B[j++]);\nwhile (i < n) out.push(A[i++]);\nwhile (j < m) out.push(B[j++]);\nprint(out.join(" "));\n',
        py: 'import sys\n\nd = sys.stdin.read().split()\np = 0\nn = int(d[p]); p += 1\nm = int(d[p]); p += 1\nA = [int(x) for x in d[p:p + n]]; p += n\nB = [int(x) for x in d[p:p + m]]\ni = j = 0\nout = []\nwhile i < n and j < m:\n    if A[i] <= B[j]:\n        out.append(A[i]); i += 1\n    else:\n        out.append(B[j]); j += 1\nout.extend(A[i:])\nout.extend(B[j:])\nprint(" ".join(str(x) for x in out))\n',
        cpp: 'int main() {\n    int n, m;\n    cin >> n >> m;\n    int A[40000], B[40000];\n    for (int i = 0; i < n; i = i + 1) cin >> A[i];\n    for (int i = 0; i < m; i = i + 1) cin >> B[i];\n    int i = 0, j = 0, first = 1;\n    while (i < n && j < m) {\n        int v;\n        if (A[i] <= B[j]) { v = A[i]; i = i + 1; } else { v = B[j]; j = j + 1; }\n        if (!first) cout << " ";\n        cout << v; first = 0;\n    }\n    while (i < n) { if (!first) cout << " "; cout << A[i]; first = 0; i = i + 1; }\n    while (j < m) { if (!first) cout << " "; cout << B[j]; first = 0; j = j + 1; }\n    cout << endl;\n    return 0;\n}\n',
      },
    },
    {
      id: 'shortest',
      title: 'Shortest path, weighted or not',
      brief: 'The first line holds n and m. Then m lines hold u v w: an edge from u to v with weight w. All weights are 1 in the first case set and larger in the second. Print the shortest distance from node 0 to node n-1, or -1 if there is no path.',
      budgetMs: 1200,
      approach: { name: 'Dijkstra when weights appear, BFS when they do not', re: /dijkstra|priority|heap|queue|dist/i,
        why: 'With unit weights a BFS queue gives the shortest path in O(V + E). With arbitrary weights you need Dijkstra, which settles the cheapest unsettled node. Using BFS on weighted edges gives a wrong answer, which is worse than slow.' },
      complexity: 'BFS: O(V + E). Dijkstra: O((V + E) log V) with a priority queue.',
      cases: [
        { input: '4 4\n0 1 1\n1 3 1\n0 2 1\n2 3 1\n', out: '2' },
        { input: '4 3\n0 1 5\n1 3 5\n0 2 1\n', out: '10' },
        { input: '3 1\n0 1 1\n', out: '-1' },
      ],
      big: { n: 400, gen: n => { let out = n + ' ' + (n * 2) + '\n'; for (let i = 0; i < n; i++) { out += i + ' ' + ((i + 1) % n) + ' ' + (1 + (i % 3)) + '\n'; out += i + ' ' + ((i + 7) % n) + ' ' + (2 + (i % 5)) + '\n'; } return out; }, expect: 'computed' },
      starter: {
        js: '// Dijkstra: works for unit and weighted edges\nconst d = readAll().trim().split(/\\s+/);\nlet p = 0;\nconst n = +d[p++], m = +d[p++];\nconst adj = Array.from({ length: n }, () => []);\nfor (let i = 0; i < m; i++) { const u = +d[p++], v = +d[p++], w = +d[p++]; adj[u].push([v, w]); }\nconst dist = new Array(n).fill(Infinity);\ndist[0] = 0;\nconst used = new Array(n).fill(false);\nfor (let k = 0; k < n; k++) {\n  let best = -1;\n  for (let i = 0; i < n; i++) if (!used[i] && dist[i] < Infinity && (best < 0 || dist[i] < dist[best])) best = i;\n  if (best < 0) break;\n  used[best] = true;\n  for (const [v, w] of adj[best]) if (dist[best] + w < dist[v]) dist[v] = dist[best] + w;\n}\nprint(dist[n - 1] === Infinity ? -1 : dist[n - 1]);\n',
        py: 'import sys\n\nd = sys.stdin.read().split()\np = 0\nn = int(d[p]); p += 1\nm = int(d[p]); p += 1\nadj = [[] for _ in range(n)]\nfor _ in range(m):\n    u = int(d[p]); v = int(d[p+1]); w = int(d[p+2]); p += 3\n    adj[u].append((v, w))\nINF = float("inf")\ndist = [INF] * n\ndist[0] = 0\nused = [False] * n\nfor _ in range(n):\n    best = -1\n    for i in range(n):\n        if not used[i] and dist[i] < INF and (best < 0 or dist[i] < dist[best]):\n            best = i\n    if best < 0:\n        break\n    used[best] = True\n    for v, w in adj[best]:\n        if dist[best] + w < dist[v]:\n            dist[v] = dist[best] + w\nprint(-1 if dist[n-1] == INF else dist[n-1])\n',
        cpp: 'int main() {\n    int n, m;\n    cin >> n >> m;\n    int eu[2000], ev[2000], ew[2000];\n    for (int i = 0; i < m; i = i + 1) { cin >> eu[i] >> ev[i] >> ew[i]; }\n    int BIG = 1000000000;\n    int dist[400];\n    int used[400];\n    for (int i = 0; i < n; i = i + 1) { dist[i] = BIG; used[i] = 0; }\n    dist[0] = 0;\n    for (int k = 0; k < n; k = k + 1) {\n        int best = -1;\n        for (int i = 0; i < n; i = i + 1) if (!used[i] && dist[i] < BIG && (best < 0 || dist[i] < dist[best])) best = i;\n        if (best < 0) break;\n        used[best] = 1;\n        for (int e = 0; e < m; e = e + 1) {\n            if (eu[e] == best && dist[best] + ew[e] < dist[ev[e]]) dist[ev[e]] = dist[best] + ew[e];\n        }\n    }\n    if (dist[n - 1] >= BIG) cout << -1 << endl; else cout << dist[n - 1] << endl;\n    return 0;\n}\n',
      },
    },
  ];

  const LANGS = [
    { id: 'js', label: 'JavaScript', note: 'runs in a worker, 2 s limit' },
    { id: 'py', label: 'Python', note: 'real CPython in WASM, loaded when picked' },
    { id: 'cpp', label: 'C++', note: 'subset interpreter, refuses what it cannot run' },
  ];

  /* ---------- runners ---------- */
  const JS_WORKER = `
    self.onmessage = function (e) {
      const { code, input } = e.data;
      const lines = [];
      const readAll = () => input;
      const print = (...a) => lines.push(a.join(' '));
      try {
        const fn = new Function('readAll', 'print', code);
        fn(readAll, print);
        self.postMessage({ ok: true, out: lines.join('\\n') });
      } catch (err) {
        self.postMessage({ ok: false, error: (err && err.name ? err.name + ': ' : '') + (err && err.message || String(err)) });
      }
    };`;

  const PY_WORKER = `
    let pyodide = null;
    self.onmessage = async function (e) {
      const { code, input, boot } = e.data;
      try {
        if (!pyodide) {
          importScripts('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js');
          pyodide = await loadPyodide();
          self.postMessage({ ready: true });
          if (boot) return;
        }
        if (boot) { self.postMessage({ ready: true }); return; }
        let out = '';
        pyodide.setStdout({ batched: (s) => { out += s + '\\n'; } });
        // stdin goes in as a real StringIO: the callback form hands over only
        // the first 8 KB of a long input, which would silently truncate it
        pyodide.globals.set('__DL_INPUT__', input);
        await pyodide.runPythonAsync('import sys, io\\nsys.stdin = io.StringIO(__DL_INPUT__)');
        await pyodide.runPythonAsync(code);
        self.postMessage({ ok: true, out: out.replace(/\\n$/, '') });
      } catch (err) {
        const text = String(err && err.message || err);
        self.postMessage({ ok: false, error: text.split('\\n').slice(0, 8).join('\\n') });
      }
    };`;

  const CPP_WORKER = `
    self.onmessage = null;
    importScripts(new URL('cppsub.js', self.__base || location.href).href);
    self.onmessage = function (e) {
      const { code, input } = e.data;
      try {
        const r = CppSub.run(code, input);
        self.postMessage({ ok: true, out: String(r.stdout).replace(/\\n$/, '') });
      } catch (err) {
        const kind = err && err.unsupported;
        if (kind === 'timeout') self.postMessage({ ok: false, timeout: true, error: 'the program ran too long' });
        else self.postMessage({ ok: false, refused: kind || null, error: String(err && err.message || err) });
      }
    };`;

  const SOURCES = { js: JS_WORKER, py: PY_WORKER, cpp: CPP_WORKER };

  function runOnce(lang, code, input, limitMs) {
    return new Promise(resolve => {
      let worker;
      const url = URL.createObjectURL(new Blob(['self.__base = ' + JSON.stringify(location.href) + ';\n' + SOURCES[lang]], { type: 'text/javascript' }));
      worker = new Worker(url);
      let settled = false;
      const done = res => {
        if (settled) return;
        settled = true;
        try { worker.terminate(); } catch (e) {}
        URL.revokeObjectURL(url);
        resolve(res);
      };
      const timer = setTimeout(() => done({ ok: false, timeout: true, error: 'stopped after ' + limitMs + ' ms' }), limitMs);
      worker.onmessage = e => { clearTimeout(timer); done(e.data); };
      worker.onerror = e => { clearTimeout(timer); done({ ok: false, error: e.message || 'worker error' }); };
      worker.postMessage({ code, input });
    });
  }

  /* Python is heavy to start, so it gets one worker that is warmed when the
     language is picked. The 2 s limit then covers the program, not the boot. */
  const Py = (function () {
    let worker = null, ready = null, queue = Promise.resolve();

    function boot() {
      if (ready) return ready;
      const url = URL.createObjectURL(new Blob([PY_WORKER], { type: 'text/javascript' }));
      worker = new Worker(url);
      ready = new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('CPython did not start in 60 s')), 60000);
        worker.onmessage = e => {
          if (e.data && e.data.ready) { clearTimeout(t); resolve(); }
        };
        worker.onerror = e => { clearTimeout(t); reject(new Error(e.message || 'worker error')); };
        worker.postMessage({ boot: true });
      });
      ready.catch(() => { worker = null; ready = null; });
      return ready;
    }

    function run(code, input, limitMs) {
      const job = queue.then(() => new Promise((resolve) => {
        const started = Date.now();
        let settled = false;
        const finish = res => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(res);
        };
        const timer = setTimeout(() => {
          // a runaway program cannot be interrupted inside the same worker, so
          // the worker is thrown away and the next run starts a fresh one
          try { worker.terminate(); } catch (e) {}
          worker = null; ready = null;
          finish({ ok: false, timeout: true, error: 'stopped after ' + limitMs + ' ms' });
        }, limitMs);
        worker.onmessage = e => {
          if (e.data && e.data.ready) return;
          finish(Object.assign({ ms: Date.now() - started }, e.data));
        };
        worker.onerror = e => finish({ ok: false, error: e.message || 'worker error' });
        worker.postMessage({ code, input });
      }));
      queue = job.then(() => undefined, () => undefined);
      return job;
    }

    async function warm() {
      await boot();
      // one throwaway run: the first compile inside a fresh CPython is the
      // expensive one, and it should not be charged to the user's program
      await run('print(1)', '', 20000).catch(() => {});
    }

    return { boot, warm, run, isReady: () => !!worker };
  })();

  async function run(lang, code, input, limitMs) {
    if (lang === 'py') {
      await Py.warm();
      return Py.run(code, input, limitMs);
    }
    return runOnce(lang, code, input, limitMs);
  }

  return { PROBLEMS, LANGS, runOnce, run, Py };
})();

/* ============================================================
   The page: language switch, editor, three-line report.
   ============================================================ */
AutoGrade.UI = (function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function mount(host) {
    let lang = 'js';
    let problem = AutoGrade.PROBLEMS[0];
    let code = {};
    let busy = false;
    let report = null;
    let pyState = 'idle';   // idle | loading | ready | failed
    let skelOn = false;     // a run is slow enough to be worth a skeleton
    let skelTimer = null;
    const LIMIT = 2000;

    const key = (p, l) => p.id + ':' + l;
    const current = () => code[key(problem, lang)] != null ? code[key(problem, lang)] : problem.starter[lang];

    function setLang(next) {
      if (next === lang) return;
      lang = next;
      report = null;
      if (lang === 'py') {
        pyState = 'loading';
        paint();
        AutoGrade.Py.warm().then(() => { pyState = 'ready'; if (lang === 'py') paint(); })
          .catch(() => { pyState = 'failed'; if (lang === 'py') paint(); });
        return;
      }
      paint();
    }

    function paint() {
      const starter = current();
      host.innerHTML =
        '<div class="ag-top">' +
          '<div class="ag-problems">' + AutoGrade.PROBLEMS.map(p =>
            '<button class="ag-prob' + (p.id === problem.id ? ' on' : '') + '" data-prob="' + p.id + '">' + p.title + '</button>').join('') + '</div>' +
          '<div class="ag-langs">' + AutoGrade.LANGS.map(l =>
            '<button class="btn sm' + (l.id === lang ? ' primary' : '') + '" data-lang="' + l.id + '" aria-pressed="' + (l.id === lang) + '">' + l.label + '</button>').join('') +
          '</div>' +
        '</div>' +
        '<div class="ag-brief"><h3>' + esc(problem.title) + '</h3><p>' + esc(problem.brief) + '</p>' +
          '<p class="ag-lang-note">' + (AutoGrade.LANGS.find(l => l.id === lang) || {}).note + '</p></div>' +
        (lang === 'py' && pyState === 'loading' ? '<p class="ag-loading" role="status">Loading real CPython. Measured: about 6 seconds on a 10 Mbps connection, about 13 seconds on 4 Mbps. It is cached after the first time, so this only happens once.</p>' +
          (typeof Motion !== 'undefined' ? Motion.skeleton('Starting the interpreter', 4) : '') : '') +
        (lang === 'py' && pyState === 'failed' ? '<p class="ag-loading" role="status">CPython did not load. Check the connection and pick Python again.</p>' : '') +
        (lang === 'cpp' ? '<p class="ag-cppnote">This runs a C++ subset: declarations, arrays, structs, functions, loops, cin and cout. It refuses templates, the STL, classes and pointers with a named reason rather than guessing. The JavaScript and Python versions of this problem are always available if you need the full language.</p>' : '') +
        '<textarea class="ag-editor" data-editor spellcheck="false" aria-label="Your code">' + esc(starter) + '</textarea>' +
        '<div class="ag-actions">' +
          '<button class="btn sm primary" data-run' + (busy ? ' disabled' : '') + '>' + (busy ? 'Running' : 'Run the tests') + '</button>' +
          '<button class="btn sm hold" type="button" data-reset>Hold to reset the starter</button>' +
          '<span class="ag-limit">2 s limit per run</span>' +
        '</div>' +
        (report ? reportHTML(report) : (skelOn && typeof Motion !== 'undefined' ? Motion.skeleton('Running the tests', 3) : ''));

      host.querySelectorAll('[data-prob]').forEach(b => b.addEventListener('click', () => {
        problem = AutoGrade.PROBLEMS.find(p => p.id === b.dataset.prob);
        report = null;
        paint();
      }));
      host.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
      const ed = host.querySelector('[data-editor]');
      ed.addEventListener('input', () => { code[key(problem, lang)] = ed.value; });
      host.querySelector('[data-run]').addEventListener('click', () => submit(ed.value));
      const resetBtn = host.querySelector('[data-reset]');
      if (resetBtn) {
        if (typeof Motion !== 'undefined') {
          // his own edits are the only copy of that code, so it takes a hold
          Motion.hold(resetBtn, {
            onConfirm: () => {
              code[key(problem, lang)] = null;
              report = null;
              paint();
            },
          });
        } else {
          resetBtn.addEventListener('click', () => {
            code[key(problem, lang)] = null;
            report = null;
            paint();
          });
        }
      }
    }

    function reportHTML(r) {
      const okCases = r.cases.filter(c => c.pass).length;
      const budgetLine = r.big.error
        ? '<b class="bad">did not run</b> ' + esc(String(r.big.error).split('\n')[0].slice(0, 90))
        : r.big.timeout
          ? '<b class="bad">over budget</b> the large input did not finish inside ' + r.budgetMs + ' ms'
          : '<b class="' + (r.big.ok ? 'good' : 'bad') + '">' + (r.big.ok ? 'inside budget' : 'over budget') + '</b> ' + r.big.ms + ' ms for n = ' + r.big.n + ' (budget ' + r.budgetMs + ' ms)';
      const approachLine = r.approach.found
        ? '<b class="good">fits</b> ' + esc(r.approach.name) + ' is in your code'
        : '<b class="warn">not seen</b> the tests ' + (r.allPass ? 'pass' : 'do not all pass') + ', but I could not find ' + esc(r.approach.name) + ' in your code';
      return '<div class="ag-report resolve">' +
        '<div class="ag-line"><span class="ag-k">right answers</span><span class="ag-v">' + (r.allPass ? '<b class="good">' + okCases + ' of ' + r.cases.length + ' cases pass</b>' : '<b class="bad">' + okCases + ' of ' + r.cases.length + ' cases pass</b>') + '</span></div>' +
        '<div class="ag-line"><span class="ag-k">time budget</span><span class="ag-v">' + budgetLine + '</span></div>' +
        '<div class="ag-line"><span class="ag-k">approach</span><span class="ag-v">' + approachLine + '</span></div>' +
        (r.refusal ? '<div class="ag-refusal"><b>Not supported here:</b> ' + esc(r.refusal) + '</div>' : '') +
        (r.error ? '<pre class="ag-error">' + esc(r.error) + '</pre>' : '') +
        (r.cases.some(c => !c.pass && c.detail) ? '<details class="ag-details"><summary>Which case failed</summary><pre>' + esc(r.cases.filter(c => !c.pass && c.detail).map(c => c.detail).join('\n\n').slice(0, 900)) + '</pre></details>' : '') +
        '<div class="ag-reveal"><h4>The intended approach</h4><p>' + esc(r.approach.why) + '</p><p class="ag-complexity">' + esc(r.complexity) + '</p></div>' +
        '</div>';
    }

    async function submit(src) {
      if (busy) return;
      busy = true;
      report = null;
      skelOn = false;
      paint();
      // only a wait long enough to notice gets a skeleton, so a fast run never flickers
      clearTimeout(skelTimer);
      skelTimer = setTimeout(() => { if (busy) { skelOn = true; paint(); } }, 140);
      const cases = [];
      for (const c of problem.cases) {
        const res = await AutoGrade.run(lang, src, c.input, LIMIT);
        const got = (res.out || '').trim();
        cases.push({ pass: !res.error && !res.timeout && got === c.out.trim(), detail: res.error ? 'error: ' + res.error : (res.timeout ? 'stopped after the limit' : 'expected:\n' + c.out.trim() + '\n\ngot:\n' + got.slice(0, 400)) });
      }
      const bigInput = problem.big.gen(problem.big.n);
      const t0 = performance.now();
      const big = await AutoGrade.run(lang, src, bigInput, Math.max(LIMIT, problem.budgetMs * 4));
      const ms = Math.round(performance.now() - t0);
      const found = problem.approach.re.test(src);
      report = {
        cases,
        allPass: cases.every(c => c.pass),
        big: { ok: !big.timeout && !big.error && ms <= problem.budgetMs, ms, n: problem.big.n, timeout: !!big.timeout, error: big.error || null },
        budgetMs: problem.budgetMs,
        approach: { found, name: problem.approach.name, why: problem.approach.why },
        complexity: problem.complexity,
        refusal: big.refused ? big.error : (cases.find(c => c.detail && c.detail.startsWith('error: ')) ? null : null),
        error: big.error && !big.timeout && !big.refused ? big.error : (cases.find(c => c.detail && c.detail.startsWith('error: ')) ? cases.find(c => c.detail && c.detail.startsWith('error: ')).detail.replace('error: ', '') : null),
      };
      if (big.refused) report.refusal = big.error;
      clearTimeout(skelTimer);
      skelOn = false;
      busy = false;
      paint();
      if (typeof Sound !== 'undefined') Sound.play('verdict', { ok: !!(report.allPass && report.big.ok && report.approach.found) });
      if (report.allPass && report.big.ok && report.approach.found && typeof burst === 'function') {
        const btn = host.querySelector('[data-run]');
        const r = btn ? btn.getBoundingClientRect() : { left: window.innerWidth / 2, top: 200, width: 0, height: 0 };
        burst(r.left + r.width / 2, r.top + r.height / 2);
      }
    }

    paint();
  }

  return { mount };
})();
