/* ============================================================
   sorting shit · visualiser
   Every algorithm here is a step generator. A generator returns
   frames; a frame is a caption plus a snapshot of the structure.
   The player walks the frames and the renderer draws them.
   ============================================================ */

const Viz = (function () {

  const clone = a => a.slice();

  /* ---------- searching ---------- */
  function linearSearch(input, o) {
    const arr = clone(input), target = o.target;
    const f = [];
    let cmp = 0;
    f.push({ arr, cap: `looking for ${target} in an unsorted array`, stats: { comparisons: 0 } });
    for (let i = 0; i < arr.length; i++) {
      cmp++;
      const hi = {};
      for (let k = 0; k < i; k++) hi[k] = 'dim';
      hi[i] = arr[i] === target ? 'hit' : 'cmp';
      f.push({
        arr, hi, ptrs: { i },
        cap: `compare arr[${i}] = ${arr[i]} with ${target}`,
        stats: { comparisons: cmp },
      });
      if (arr[i] === target) {
        f.push({ arr, hi: { [i]: 'hit' }, ptrs: { i }, cap: `found ${target} at index ${i} after ${cmp} comparisons`, stats: { comparisons: cmp } });
        return f;
      }
    }
    f.push({ arr, cap: `${target} is not in the array, ${cmp} comparisons used`, stats: { comparisons: cmp } });
    return f;
  }

  function binarySearch(input, o) {
    const arr = clone(input), target = o.target;
    const f = [];
    let lo = 0, hi = arr.length - 1, cmp = 0;
    const win = () => { const w = {}; for (let k = lo; k <= hi; k++) w[k] = 'window'; return w; };
    f.push({ arr, hi: win(), ptrs: { lo, hi }, cap: `sorted array, searching for ${target}`, stats: { comparisons: 0 } });
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      cmp++;
      const h = win();
      h[mid] = 'cmp';
      f.push({ arr, hi: h, ptrs: { lo, mid, hi }, cap: `mid = ${mid}, arr[${mid}] = ${arr[mid]}`, stats: { comparisons: cmp } });
      if (arr[mid] === target) {
        const hh = win(); hh[mid] = 'hit';
        f.push({ arr, hi: hh, ptrs: { mid }, cap: `found ${target} at index ${mid} in ${cmp} comparisons`, stats: { comparisons: cmp } });
        return f;
      }
      if (arr[mid] < target) {
        for (let k = lo; k <= mid; k++) h[k] = 'dim';
        f.push({ arr, hi: h, ptrs: { lo: mid + 1, hi }, cap: `${arr[mid]} < ${target}, discard the left half`, stats: { comparisons: cmp } });
        lo = mid + 1;
      } else {
        for (let k = mid; k <= hi; k++) h[k] = 'dim';
        f.push({ arr, hi: h, ptrs: { lo, hi: mid - 1 }, cap: `${arr[mid]} > ${target}, discard the right half`, stats: { comparisons: cmp } });
        hi = mid - 1;
      }
    }
    f.push({ arr, hi: {}, cap: `window is empty, ${target} is not present (${cmp} comparisons)`, stats: { comparisons: cmp } });
    return f;
  }

  /* ---------- array operations ---------- */
  function arrayOps(input) {
    let arr = clone(input);
    const f = [];
    f.push({ arr: clone(arr), cap: 'a contiguous block: index i lives at base + i * 4 bytes' });
    f.push({ arr: clone(arr), hi: { 2: 'hit' }, cap: 'access arr[2] is one multiply and one add: O(1)' });
    const at = 3, value = 99;
    f.push({ arr: clone(arr), cap: `insert ${value} at index ${at}: everything from ${at} shifts right` });
    for (let i = arr.length; i > at; i--) {
      const h = {}; h[i - 1] = 'cmp'; h[i] = 'swap';
      f.push({ arr: clone(arr), hi: h, cap: `shift arr[${i - 1}] = ${arr[i - 1]} to index ${i}` });
      arr[i] = arr[i - 1];
    }
    arr[at] = value;
    f.push({ arr: clone(arr), hi: { [at]: 'hit' }, cap: `write ${value} into the gap. ${arr.length - at - 1} elements moved: O(n)` });
    const del = 1;
    f.push({ arr: clone(arr), hi: { [del]: 'swap' }, cap: `delete index ${del}: close the gap from the right` });
    for (let i = del; i < arr.length - 1; i++) { arr[i] = arr[i + 1]; }
    arr.pop();
    f.push({ arr: clone(arr), cap: 'delete is also O(n): every element after the gap moved one slot left' });
    return f;
  }

  /* ---------- sorting ---------- */
  function bubble(input) {
    const arr = clone(input), n = arr.length, f = [];
    const done = {};
    let cmp = 0, swaps = 0;
    const snap = (cap, hi) => f.push({ arr: clone(arr), hi: Object.assign({}, done, hi), cap, stats: { comparisons: cmp, swaps } });
    snap('bubble sort: compare neighbours, swap when the left one is bigger');
    for (let pass = 0; pass < n - 1; pass++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - pass; j++) {
        cmp++;
        snap(`pass ${pass + 1}: compare ${arr[j]} and ${arr[j + 1]}`, { [j]: 'cmp', [j + 1]: 'cmp' });
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps++; swapped = true;
          snap(`swap: ${arr[j + 1]} > ${arr[j]}`, { [j]: 'swap', [j + 1]: 'swap' });
        }
      }
      done[n - 1 - pass] = 'done';
      snap(`end of pass ${pass + 1}: ${arr[n - 1 - pass]} is locked in place`, {});
      if (!swapped) { snap('no swaps in the pass, the array is already sorted', {}); break; }
    }
    for (let k = 0; k < n; k++) done[k] = 'done';
    snap('sorted', {});
    return f;
  }

  function selection(input) {
    const arr = clone(input), n = arr.length, f = [];
    const done = {};
    let cmp = 0, swaps = 0;
    const snap = (cap, hi) => f.push({ arr: clone(arr), hi: Object.assign({}, done, hi), cap, stats: { comparisons: cmp, swaps } });
    snap('selection sort: find the smallest in the unsorted part, swap it to the front');
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        cmp++;
        snap(`compare ${arr[j]} with the current minimum ${arr[min]}`, { [j]: 'cmp', [min]: 'pivot' });
        if (arr[j] < arr[min]) min = j;
      }
      if (min !== i) {
        [arr[i], arr[min]] = [arr[min], arr[i]];
        swaps++;
        snap(`swap ${arr[min]} into position ${i}`, { [i]: 'swap', [min]: 'swap' });
      }
      done[i] = 'done';
      snap(`position ${i} is final`, {});
    }
    done[n - 1] = 'done';
    snap('sorted', {});
    return f;
  }

  function insertion(input) {
    const arr = clone(input), n = arr.length, f = [];
    let cmp = 0, shifts = 0;
    const snap = (cap, hi) => f.push({ arr: clone(arr), hi: hi || {}, cap, stats: { comparisons: cmp, shifts } });
    snap('insertion sort: the left part is sorted, each new element slides into place');
    for (let i = 1; i < n; i++) {
      const key = arr[i];
      snap(`take ${key} from index ${i}`, { [i]: 'pivot' });
      let j = i - 1;
      while (j >= 0 && arr[j] > key) {
        cmp++;
        arr[j + 1] = arr[j]; shifts++;
        snap(`${arr[j]} > ${key}, shift it right`, { [j]: 'cmp', [j + 1]: 'swap' });
        j--;
      }
      arr[j + 1] = key;
      snap(`drop ${key} into index ${j + 1}`, { [j + 1]: 'hit' });
    }
    snap('sorted', {});
    return f;
  }

  function merge(input) {
    const arr = clone(input), f = [];
    let cmp = 0, writes = 0;
    const snap = (cap, hi) => f.push({ arr: clone(arr), hi: hi || {}, cap, stats: { comparisons: cmp, writes } });
    snap('merge sort: split to single elements, then merge sorted runs');
    function sort(l, r) {
      if (l >= r) return;
      const m = l + Math.floor((r - l) / 2);
      snap(`split ${l}..${r} into ${l}..${m} and ${m + 1}..${r}`, {});
      sort(l, m); sort(m + 1, r);
      const left = arr.slice(l, m + 1), right = arr.slice(m + 1, r + 1);
      let i = 0, j = 0, k = l;
      while (i < left.length && j < right.length) {
        cmp++;
        if (left[i] <= right[j]) arr[k++] = left[i++];
        else arr[k++] = right[j++];
        writes++;
      }
      while (i < left.length) { arr[k++] = left[i++]; writes++; }
      while (j < right.length) { arr[k++] = right[j++]; writes++; }
      const h = {}; for (let x = l; x <= r; x++) h[x] = 'done';
      snap(`merge back into ${l}..${r}`, h);
    }
    sort(0, arr.length - 1);
    snap('sorted', {});
    return f;
  }

  function quick(input) {
    const arr = clone(input), f = [];
    let cmp = 0, swaps = 0;
    const fixed = {};
    const snap = (cap, hi) => f.push({ arr: clone(arr), hi: Object.assign({}, fixed, hi), cap, stats: { comparisons: cmp, swaps } });
    snap('quick sort: partition around a pivot, the pivot lands where it belongs');
    function sort(low, high) {
      if (low >= high) { if (low === high) fixed[low] = 'done'; return; }
      const pivot = arr[high];
      snap(`partition ${low}..${high} around pivot ${pivot}`, { [high]: 'pivot' });
      let i = low - 1;
      for (let j = low; j < high; j++) {
        cmp++;
        snap(`compare ${arr[j]} with pivot ${pivot}`, { [j]: 'cmp', [high]: 'pivot' });
        if (arr[j] <= pivot) {
          i++;
          if (i !== j) { [arr[i], arr[j]] = [arr[j], arr[i]]; swaps++; snap(`swap ${arr[j]} and ${arr[i]}`, { [i]: 'swap', [j]: 'swap' }); }
        }
      }
      [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
      swaps++;
      fixed[i + 1] = 'done';
      snap(`pivot ${pivot} is home at index ${i + 1}`, {});
      sort(low, i);
      sort(i + 2, high);
    }
    sort(0, arr.length - 1);
    for (let k = 0; k < arr.length; k++) fixed[k] = 'done';
    snap('sorted', {});
    return f;
  }

  /* ---------- linked lists ---------- */
  function listOps(input) {
    const f = [];
    let nodes = clone(input);
    const snap = (cap, hi, extra) => f.push(Object.assign({ nodes: clone(nodes), hi: hi || {}, cap }, extra || {}));
    snap('head points at the first node, the last node points at nullptr');
    for (let i = 0; i < nodes.length; i++) {
      snap(`walk: cur = ${nodes[i]}, follow cur->next`, { [i]: 'cur' });
    }
    snap('cur is nullptr, traversal ends. Cost: O(n)', {});
    nodes = [5, ...nodes];
    snap('insertAtBeginning(5): new node points at the old head, then head moves', { 0: 'new' });
    const target = nodes.indexOf(30) !== -1 ? 30 : nodes[nodes.length - 1];
    let idx = nodes.indexOf(target);
    for (let i = 0; i <= idx; i++) snap(`search for ${target}: checking ${nodes[i]}`, { [i]: 'cur' });
    snap(`found ${target} at position ${idx}`, { [idx]: 'hit' });
    snap(`delete ${target}: point the previous node past it, then free it`, { [idx]: 'dead' });
    nodes.splice(idx, 1);
    snap(`${target} removed. No shifting, only two pointer writes`, {});
    return f;
  }

  function doublyOps(input) {
    const f = [];
    let nodes = clone(input);
    const snap = (cap, hi) => f.push({ nodes: clone(nodes), hi: hi || {}, cap, doubly: true });
    snap('every node holds next and prev, so the chain runs both ways');
    for (let i = 0; i < nodes.length; i++) snap(`forward: ${nodes[i]}`, { [i]: 'cur' });
    for (let i = nodes.length - 1; i >= 0; i--) snap(`backward: ${nodes[i]} via prev`, { [i]: 'cur' });
    const target = nodes.indexOf(20) !== -1 ? 20 : nodes[nodes.length - 1], idx = nodes.indexOf(target);
    snap(`delete ${target} with only the node in hand: prev->next and next->prev are rewired`, { [idx]: 'dead' });
    nodes.splice(idx, 1);
    snap('one node gone, no walk needed to find the predecessor: O(1)', {});
    return f;
  }

  /* ---------- stack ---------- */
  function stackOps(input) {
    const f = [];
    const items = clone(input);
    const snap = (cap, state, idx) => f.push({ items: clone(items), cap, state, top: items.length - 1, hi: idx == null ? {} : { [idx]: state } });
    snap('a stack: access only at the top', null);
    [9, 21].forEach(v => {
      items.push(v);
      snap(`push(${v}) -> top is now ${v}`, 'push', items.length - 1);
    });
    snap(`peek() returns ${items[items.length - 1]} without removing it`, null, items.length - 1);
    for (let k = 0; k < 2; k++) {
      const v = items[items.length - 1];
      snap(`pop() -> ${v} leaves the stack`, 'pop', items.length - 1);
      items.pop();
      snap(`top is now ${items.length ? items[items.length - 1] : 'empty'}`, null);
    }
    snap('every operation touched only the top: O(1)', null);
    return f;
  }

  /* ---------- queue ---------- */
  function queueOps(input, o) {
    const cap = o.cap || 8;
    const slots = new Array(cap).fill(null);
    const f = [];
    let head = 0, tail = 0;
    const snap = (cap2, act) => f.push({ slots: clone(slots), head, tail, cap: cap2 || '', act: act == null ? -1 : act, size: cap });
    snap('a circular queue of 8 slots, head and tail wrap with % capacity');
    const enq = v => { slots[tail] = v; snap(`enqueue(${v}) at index ${tail}`, tail); tail = (tail + 1) % cap; };
    const deq = () => { const v = slots[head]; snap(`dequeue() returns ${v} from index ${head}`, head); slots[head] = null; head = (head + 1) % cap; };
    input.forEach(enq);
    deq();
    enq(21); enq(34);
    snap('tail wrapped past the end and reused the freed slots. No shifting, O(1)');
    deq(); deq();
    snap('each dequeue moves only head. First in, first out', head);
    return f;
  }

  /* ---------- hash ---------- */
  function hashOps(input, o) {
    const cap = o.cap || 7;
    const buckets = Array.from({ length: cap }, () => []);
    const f = [];
    const snap = (msg, act) => f.push({ buckets: buckets.map(b => b.slice()), cap: msg, size: cap, act: act == null ? -1 : act });
    snap('7 buckets. index = key % 7');
    for (const k of input) {
      const h = k % cap;
      const hit = buckets[h].length > 0;
      snap(`hash(${k}) = ${k} % 7 = ${h}${hit ? '  collision, chain it' : ''}`, h);
      buckets[h].push(k);
      snap(`${k} stored in bucket ${h}`, h);
    }
    snap('lookup is O(1) average: hash the key, scan only that bucket');
    return f;
  }

  /* ---------- BST ---------- */
  function bstInsert(input) {
    const f = [];
    let root = null;
    const layout = () => {
      const out = [];
      let rank = 0;
      const walk = (n, d) => {
        if (!n) return;
        walk(n.l, d + 1);
        out.push({ v: n.v, d, x: rank++ });
        walk(n.r, d + 1);
      };
      walk(root, 0);
      const total = Math.max(out.length, 1);
      out.forEach(o => { o.px = (o.x + 0.5) * (420 / total); o.py = o.d * 76 + 24; });
      const depth = out.reduce((m, o) => Math.max(m, o.d), 0);
      return { nodes: out, h: (depth + 1) * 76 + 12, edges: edgesOf(root, out) };
    };
    const edgesOf = (n, pos) => {
      const edges = [];
      const px = v => pos.find(p => p.v === v);
      const walk = n => {
        if (!n) return;
        [n.l, n.r].forEach(c => {
          if (!c) return;
          const a = px(n.v), b = px(c.v);
          if (a && b) edges.push({ a: n.v, b: c.v, x1: a.px, y1: a.py, x2: b.px, y2: b.py });
          walk(c);
        });
      };
      walk(n);
      return edges;
    };
    const snap = (cap, hi) => { const L = layout(); f.push({ tree: L, hi: hi || {}, cap }); };

    const insert = v => {
      if (!root) { root = { v, l: null, r: null }; snap(`insert ${v}: the tree was empty, ${v} becomes the root`, { [v]: 'act' }); return; }
      let cur = root;
      const path = {};
      while (true) {
        path[cur.v] = 'path';
        const hiNow = Object.assign({}, path, { [cur.v]: 'act' });
        snap(`insert ${v}: compare with ${cur.v}`, hiNow);
        if (v < cur.v) {
          if (!cur.l) { cur.l = { v, l: null, r: null }; snap(`${v} < ${cur.v}, so ${v} goes on the left`, Object.assign({}, path, { [v]: 'vis' })); return; }
          cur = cur.l;
        } else if (v > cur.v) {
          if (!cur.r) { cur.r = { v, l: null, r: null }; snap(`${v} > ${cur.v}, so ${v} goes on the right`, Object.assign({}, path, { [v]: 'vis' })); return; }
          cur = cur.r;
        } else return;
      }
    };
    input.forEach(insert);
    snap('inorder traversal of this tree prints the values in sorted order');
    return f;
  }

  /* ---------- what happened in this step ---------- */
  function opOf(fr) {
    const vals = Object.keys(fr.hi || {}).map(k => fr.hi[k]);
    if (vals.indexOf('swap') !== -1) return 'swap';
    if (vals.indexOf('cmp') !== -1) return 'compare';
    if (vals.indexOf('hit') !== -1) return 'found';
    if (vals.indexOf('cur') !== -1) return 'visit';
    if (vals.indexOf('new') !== -1) return 'insert';
    if (vals.indexOf('dead') !== -1) return 'delete';
    if (fr.state === 'push') return 'push';
    if (fr.state === 'pop') return 'pop';
    return 'note';
  }

  function stepInfo(fr, prev) {
    const vars = fr.ptrs ? Object.keys(fr.ptrs).map(k => k + '=' + fr.ptrs[k]).join('  ') : '';
    const metrics = fr.stats ? Object.keys(fr.stats).map(k => k + ' ' + fr.stats[k]).join('  ') : '';
    const parts = [];
    if (prev) {
      if (fr.arr && prev.arr) {
        const n = Math.min(fr.arr.length, prev.arr.length);
        for (let k = 0; k < n; k++) if (fr.arr[k] !== prev.arr[k]) parts.push('arr[' + k + '] ' + prev.arr[k] + ' → ' + fr.arr[k]);
        if (fr.arr.length !== prev.arr.length) parts.push('length ' + prev.arr.length + ' → ' + fr.arr.length);
      }
      if (fr.ptrs && prev.ptrs) Object.keys(fr.ptrs).forEach(k => { if (prev.ptrs[k] !== fr.ptrs[k]) parts.push(k + ' ' + prev.ptrs[k] + ' → ' + fr.ptrs[k]); });
      if (fr.stats && prev.stats) Object.keys(fr.stats).forEach(k => { if (prev.stats[k] !== fr.stats[k]) parts.push(k + ' ' + prev.stats[k] + ' → ' + fr.stats[k]); });
      const hi = fr.hi || {}, ph = prev.hi || {};
      Object.keys(hi).forEach(k => { if (hi[k] !== ph[k] && parts.length < 3) parts.push('index ' + k + ' becomes ' + hi[k]); });
    }
    const diff = parts.slice(0, 4).join('  ·  ');
    return {
      op: opOf(fr),
      vars: vars || 'none in this step',
      metrics: metrics || 'none counted here',
      diff: diff || (prev ? 'no data change: this step only explains' : 'first step, nothing before it'),
    };
  }

  /* ---------- the tutor: why did this step happen ---------- */
  /* Everything here is read from the frame itself: the indices that are
     highlighted, the pointers, the counters and the algorithm's own rule.
     It never claims to know something the frame does not carry. */
  function explain(algo, fr, prev) {
    const op = opOf(fr);
    const idx = Object.keys(fr.hi || {}).map(Number).sort((a, b) => a - b);
    const at = i => (fr.arr && fr.arr[i] !== undefined ? fr.arr[i] : '?');
    const vars = fr.ptrs || {};
    const st = fr.stats || {};
    const pair = idx.length >= 2 ? [idx[0], idx[1]] : null;

    if (algo === 'bubble') {
      if (op === 'compare' && pair) return 'Bubble sort compares neighbours ' + pair[0] + ' and ' + pair[1] + ' (' + at(pair[0]) + ' and ' + at(pair[1]) + '). If the left one is bigger they swap, so the largest value walks one place right on every comparison.';
      if (op === 'swap' && pair) return 'They were out of order, so they swap. The larger value has moved one position closer to the end, which is where it belongs.';
      return 'End of a pass: the last unsorted position is now final, so the next pass can stop one place earlier.';
    }
    if (algo === 'selection') {
      if (op === 'compare') return 'Selection sort compares ' + at(idx[1]) + ' with the smallest value found so far (' + at(vars.min !== undefined ? vars.min : idx[0]) + '). It only remembers the index, it does not move anything yet.';
      if (op === 'swap') return 'The smallest value in the unsorted part is swapped into position ' + (vars.i !== undefined ? vars.i : idx[0]) + '. That position is now final and never touched again.';
      return 'One more position is locked in at the front of the array.';
    }
    if (algo === 'insertion') {
      if (op === 'compare') return 'Insertion sort is shifting values right while they are bigger than the key it is holding, opening a gap for the key.';
      return 'The key is written into the gap. Everything to its left is sorted, everything to its right is not touched yet.';
    }
    if (algo === 'quick') {
      if (op === 'compare') return 'Quick sort compares the current element with the pivot. Values smaller than the pivot go to the left side of the partition.';
      if (op === 'swap') return 'A value smaller than the pivot is swapped into the left part of the partition, so the boundary moves right.';
      return 'The pivot is placed where it belongs, so it is finished forever and the two sides are sorted independently.';
    }
    if (algo === 'merge') {
      if (op === 'compare') return 'Merge sort compares the front of the two sorted halves and takes the smaller one, which is the whole merge step.';
      return 'A run is written back into the array in order.';
    }
    if (algo === 'binarySearch') {
      const mid = vars.mid;
      if (op === 'compare' && mid !== undefined) return 'The middle of the current window is index ' + mid + ' with value ' + at(mid) + '. One comparison decides which half can still contain the key, so half the window is thrown away.';
      if (op === 'found') return 'The middle element equals the key, so the search ends here.';
      return 'The window is now empty, which is the proof that the key is not in the array.';
    }
    if (algo === 'linearSearch') {
      if (op === 'compare') return 'Linear search checks index ' + idx[0] + ' (' + at(idx[0]) + ') against the key. No shortcut is possible because the array is not sorted.';
      if (op === 'found') return 'The element matches, so the search stops at index ' + idx[0] + '.';
      return 'Every element was checked and none matched.';
    }
    if (algo === 'hashOps') {
      return 'The key is hashed with % ' + (fr.size || 7) + ' to get its bucket. If that bucket already holds keys, the new one is chained behind them: that is a collision, handled without moving anything else.';
    }
    if (algo === 'bstInsert') {
      return 'The value is compared with the current node: smaller goes left, bigger goes right. That single rule is what makes the tree searchable.';
    }
    if (op === 'compare') return 'Two elements are being compared. ' + (st.comparisons != null ? 'That is comparison number ' + st.comparisons + '.' : '');
    if (op === 'swap') return 'Two elements are out of order and are exchanged. ' + (st.swaps != null ? 'That is swap number ' + st.swaps + '.' : '');
    return fr.cap || 'This step reports the state without changing anything.';
  }

  /* ---------- your own numbers ---------- */
  const LIST_RULES = {
    arrayOps:     { min: 4, max: 10, hint: 'the insert and delete steps need a few elements to move' },
    linearSearch: { min: 2, max: 10 },
    binarySearch: { min: 2, max: 10, sorted: true },
    bubble:       { min: 2, max: 10 },
    selection:    { min: 2, max: 10 },
    insertion:    { min: 2, max: 10 },
    merge:        { min: 2, max: 10 },
    quick:        { min: 2, max: 10 },
    listOps:      { min: 2, max: 6 },
    doublyOps:    { min: 2, max: 6 },
    stackOps:     { min: 1, max: 6 },
    queueOps:     { min: 1, max: 5, hint: 'the ring has 8 slots and the demo also enqueues two more' },
    hashOps:      { min: 2, max: 10 },
    bstInsert:    { min: 2, max: 8 },
    tree3d:       { min: 3, max: 12, hint: 'a tree needs at least three values' },
  };

  function parseList(text, o) {
    o = o || {};
    const rule = LIST_RULES[o.algo] || { min: 2, max: 10 };
    const raw = String(text == null ? '' : text).trim();
    if (!raw) return { ok: false, error: 'Type a few numbers first, separated by commas or spaces.' };
    const parts = raw.split(/[\s,;]+/).filter(Boolean);
    const bad = parts.find(p => !/^\d+$/.test(p));
    if (bad) return { ok: false, error: '\u201c' + bad + '\u201d is not a whole number. Use digits, separated by commas or spaces.' };
    let values = parts.map(Number);
    if (values.some(v => v > 999)) return { ok: false, error: 'Keep every number between 0 and 999.' };
    if (values.length < rule.min) return { ok: false, error: 'Use at least ' + rule.min + ' numbers' + (rule.hint ? ': ' + rule.hint : '.') };
    if (values.length > rule.max) return { ok: false, error: 'Use at most ' + rule.max + ' numbers for this one.' };
    let note = 'Running your numbers: ' + values.join(', ') + '.';
    if (rule.sorted) {
      const sorted = values.slice().sort((a, b) => a - b);
      if (sorted.join() !== values.join()) { values = sorted; note = 'Binary search needs sorted data, so I sorted yours: ' + values.join(', ') + '.'; }
    }
    let target = null;
    if (o.target !== null && o.target !== undefined && String(o.target).trim() !== '') {
      if (!/^\d+$/.test(String(o.target).trim())) return { ok: false, error: 'The number to find has to be a whole number between 0 and 999.' };
      target = Number(o.target);
      if (target > 999) return { ok: false, error: 'The number to find has to be between 0 and 999.' };
      if (values.indexOf(target) === -1) note += ' ' + target + ' is not in your list, so the run ends by showing that it is not there.';
    }
    return { ok: true, values, target, note };
  }

  const GEN = {
    linearSearch, binarySearch, arrayOps,
    bubble, selection, insertion, merge, quick,
    listOps, doublyOps, stackOps, queueOps, hashOps, bstInsert,
  };

  function framesFor(viz) {
    if (!viz || !GEN[viz.algo]) return null;
    return GEN[viz.algo](viz.input || [], viz);
  }

  /* ---------- renderers ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function renderBars(fr) {
    const max = Math.max(...fr.arr, 1);
    return `<div class="bars">${fr.arr.map((v, i) => {
      const cls = (fr.hi && fr.hi[i]) ? fr.hi[i] : '';
      const h = Math.max(12, Math.round((v / max) * 165));
      return `<div class="vbar ${cls}" style="height:${h}px;--i:${i}"><span>${v}</span></div>`;
    }).join('')}</div>`;
  }

  /* Bars are updated in place so heights can animate between steps. */
  function updateBars(stage, fr) {
    const max = Math.max(...fr.arr, 1);
    let wrap = stage.querySelector('.bars');
    if (!wrap || wrap.children.length !== fr.arr.length) {
      stage.innerHTML = renderBars(fr);
      return;
    }
    Array.from(wrap.children).forEach((bar, i) => {
      const cls = 'vbar ' + ((fr.hi && fr.hi[i]) ? fr.hi[i] : '');
      if (bar.className !== cls.trim()) bar.className = cls.trim();
      const h = Math.max(12, Math.round((fr.arr[i] / max) * 165)) + 'px';
      if (bar.style.height !== h) bar.style.height = h;
      const label = bar.querySelector('span');
      if (label && label.textContent !== String(fr.arr[i])) label.textContent = fr.arr[i];
    });
  }

  function renderCells(fr) {
    const ptr = fr.ptrs || {};
    const byIdx = {};
    Object.keys(ptr).forEach(k => { (byIdx[ptr[k]] = byIdx[ptr[k]] || []).push(k); });
    return `<div><div class="cells">${fr.arr.map((v, i) => {
      const cls = (fr.hi && fr.hi[i]) ? fr.hi[i] : '';
      return `<div class="cell ${cls}">${v}<small>${i}</small></div>`;
    }).join('')}</div>
    <div class="ptrs">${fr.arr.map((_, i) => `<div class="ptr">${(byIdx[i] || []).map(p => `<span>${esc(p)}</span>`).join(' ')}</div>`).join('')}</div></div>`;
  }

  function renderList(fr) {
    const nodes = fr.nodes.map((v, i) => {
      const cls = (fr.hi && fr.hi[i]) ? fr.hi[i] : '';
      return `<div class="node ${cls}" data-rd-node="${i}"><div class="val">${v}</div><div class="lnk">${fr.doubly ? '⇄' : '→'}</div></div>`;
    }).join('');
    return `<div><div class="nodes" data-rd="dom" data-rd-mode="home">${nodes}<span class="nullptr">nullptr</span></div>
      <div class="list-label">head${fr.doubly ? '  ·  next and prev pointers' : ''}  ·  drag any node</div></div>`;
  }

  function renderStack(fr) {
    const items = fr.items.map((v, i) => {
      const cls = i === fr.items.length - 1 ? 'top' : '';
      const extra = (fr.hi && fr.hi[i]) ? fr.hi[i] : '';
      return `<div class="plate ${cls} ${extra}">${v}</div>`;
    }).join('');
    return `<div><div class="stack-wrap">${items}</div><div class="stack-base"></div>
      <div class="list-label">top → ${fr.items.length ? fr.items[fr.items.length - 1] : 'empty'}</div></div>`;
  }

  function renderQueue(fr) {
    const slots = fr.slots.map((v, i) => {
      const cls = [v !== null ? 'filled' : '', i === fr.head ? 'head' : '', i === fr.tail ? 'tail' : '', i === fr.act ? 'act' : ''].join(' ');
      return `<div class="slot ${cls}">${v === null ? '' : v}</div>`;
    }).join('');
    return `<div><div class="ring">${slots}</div>
      <div class="list-label">head = ${fr.head}  ·  tail = ${fr.tail}  ·  capacity 8</div></div>`;
  }

  function renderHash(fr) {
    const rows = fr.buckets.map((b, i) => {
      const cls = i === fr.act ? 'act' : '';
      const chain = b.length ? b.map(k => `<div class="kv ${cls ? 'act' : ''}">${k}</div>`).join('<span class="arrow">→</span>') : '<span class="nullptr">empty</span>';
      return `<div class="bucket ${cls}"><div class="bucket-idx">${i}</div><div class="chain">${chain}</div></div>`;
    }).join('');
    return `<div class="buckets">${rows}</div>`;
  }

  function renderTree(fr) {
    const t = fr.tree;
    if (!t || !t.nodes.length) return '<div class="nullptr">empty tree</div>';
    const cls = v => (fr.hi && fr.hi[v]) ? fr.hi[v] : '';
    const edges = t.edges.map(e =>
      `<line data-rd-edge data-a="${e.a}" data-b="${e.b}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" class="tedge" />`).join('');
    const nodes = t.nodes.map(n =>
      `<g class="tnode ${cls(n.v)}" data-rd-node="${n.v}" data-x="${n.px}" data-y="${n.py}"><circle cx="${n.px}" cy="${n.py}" r="17" /><text x="${n.px}" y="${n.py + 5}" text-anchor="middle">${n.v}</text></g>`).join('');
    return `<div><svg class="tree-svg" data-rd="svg" data-rd-mode="home" viewBox="0 0 420 ${t.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="binary search tree, drag any node">${edges}${nodes}</svg>
      <div class="list-label">drag any node</div></div>`;
  }

  const RENDER = {
    bars: renderBars, cells: renderCells, list: renderList,
    stack: renderStack, queue: renderQueue, hash: renderHash, tree: renderTree,
  };

  /* ---------- player ---------- */
  function Player(stage, barEl, statEl, frames, type, hooks) {
    let i = 0, timer = null, speed = 700, snap = true;
    hooks = hooks || {};
    const draw = RENDER[type] || renderCells;

    function paint() {
      const fr = frames[i];
      if (snap) stage.classList.add('snap');
      if (type === 'bars') updateBars(stage, fr);
      else stage.innerHTML = draw(fr);
      const capEl = barEl.querySelector('.viz-caption');
      if (capEl) capEl.textContent = fr.cap || '';
      if (statEl) {
        const st = fr.stats || {};
        const parts = Object.keys(st).map(k => `<span class="stat">${k} <b>${st[k]}</b></span>`);
        parts.push(`<span class="stat">step <b>${i + 1}</b>/${frames.length}</span>`);
        statEl.innerHTML = parts.join('');
      }
      const prev = barEl.querySelector('[data-v="prev"]');
      const next = barEl.querySelector('[data-v="next"]');
      const play = barEl.querySelector('[data-v="play"]');
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === frames.length - 1;
      if (play) play.innerHTML = timer ? ICON.pause + 'Pause' : ICON.play + 'Play';
      if (snap) {
        snap = false;
        requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('snap')));
      }
      if (hooks.onStep) hooks.onStep(i, frames[i], i > 0 ? frames[i - 1] : null, frames.length);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } paint(); }
    function tick() {
      if (i >= frames.length - 1) { stop(); return; }
      i++; paint();
    }
    function play() {
      if (timer) return stop();
      if (i >= frames.length - 1) { i = 0; snap = true; }
      timer = setInterval(tick, speed);
      paint();
    }
    return {
      paint,
      play,
      stop,
      next() { stop(); if (i < frames.length - 1) { i++; paint(); } },
      prev() { stop(); if (i > 0) { i--; paint(); } },
      reset() { stop(); i = 0; snap = true; paint(); },
      goto(n) { stop(); i = Math.max(0, Math.min(frames.length - 1, n | 0)); snap = true; paint(); },
      index() { return i; },
      count() { return frames.length; },
      setSpeed(ms) { speed = ms; if (timer) { clearInterval(timer); timer = setInterval(tick, speed); } },
      destroy() { stop(); },
    };
  }

  const ICON = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  };

  return { framesFor, Player, ICON, RENDER, updateBars, parseList, opOf, stepInfo, explain };
})();
