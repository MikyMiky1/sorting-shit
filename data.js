/* ============================================================
   sorting shit · content model
   Everything the site teaches lives here. Views are generated
   from this data, so adding a topic means adding one object.
   ============================================================ */

const GROUPS = [
  { id: 'foundations',  label: 'Foundations',               color: '#5B7CFA', on: '#0B0D11' },
  { id: 'searching',    label: 'Searching',                 color: '#5B7CFA', on: '#0B0D11' },
  { id: 'sorting',      label: 'Sorting',                   color: '#5B7CFA', on: '#0B0D11' },
  { id: 'lists',        label: 'Linked lists',              color: '#5B7CFA', on: '#0B0D11' },
  { id: 'linear',       label: 'Stacks, queues, hashing',   color: '#5B7CFA', on: '#0B0D11' },
  { id: 'nonlinear',    label: 'Trees and graphs',          color: '#5B7CFA', on: '#0B0D11' },
  { id: 'reference',    label: 'Reference',                 color: '#5B7CFA', on: '#0B0D11' },
];

const TOPICS = [

/* ─────────────── FOUNDATIONS ─────────────── */
{
  id: 'foundations',
  group: 'foundations',
  label: 'What a data structure is',
  kicker: 'Lecture 1 · Foundations',
  title: 'Data, <em>organised</em>',
  lead: 'A data structure is a way of arranging data in memory so that the operations you care about are cheap. Pick the structure and the algorithm gets simpler. Pick wrong and no amount of clever code saves you.',
  chips: ['Classification', 'Operations', 'Abstract vs concrete'],
  blocks: [
    { h: 'Linear and non-linear', p: 'Linear structures keep elements in a sequence, so every element has a clear previous and next: arrays, linked lists, stacks, queues. Non-linear structures let one element connect to many: trees and graphs. The course opens with this split because it decides which operations can ever be fast.' },
    { h: 'The seven operations', p: 'Every structure is judged on the same short list of operations.', list: [
      'Traverse: visit every element once.',
      'Search: find an element by value or key.',
      'Insert: add an element at a given place.',
      'Delete: remove an element.',
      'Sort: put elements in order.',
      'Merge: combine two structures into one.',
      'Access: read the element at a position or key.',
    ]},
    { h: 'Abstract vs concrete', p: 'A stack is an idea (last in, first out). An array or a linked list is one way to build it. The abstract type is the contract; the implementation is the cost. This is why the same stack can be O(1) push on both an array and a linked list, while their memory behaviour is completely different.' },
  ],
  callout: { tone: 'info', text: 'Read any structure in this site the same way: what does it cost to search, insert and delete, and what does that cost buy me?' },
  facts: {
    head: ['Structure', 'Shape', 'Typical use'],
    rows: [
      ['Array', 'Linear, contiguous', 'Direct index access'],
      ['Linked list', 'Linear, chained', 'Cheap insert and delete'],
      ['Stack', 'Linear, one end', 'Undo, brackets, recursion'],
      ['Queue', 'Linear, two ends', 'Print jobs, scheduling'],
      ['Hash table', 'Keyed', 'Average O(1) lookup'],
      ['Tree', 'Hierarchy', 'Ordered data, search'],
      ['Graph', 'Relationships', 'Networks, maps, prerequisites'],
    ],
  },
},

{
  id: 'arrays',
  group: 'foundations',
  label: 'Arrays and memory',
  kicker: 'Lecture 1 · Arrays',
  title: 'Arrays: <em>address arithmetic</em>',
  lead: 'An array is one contiguous block of memory. That single fact gives it O(1) access to any index and makes insertion in the middle O(n), because everything after the gap has to move.',
  chips: ['O(1) access', 'O(n) insert', 'Contiguous'],
  viz: { type: 'cells', algo: 'arrayOps', input: [12, 27, 33, 41, 58, 66, 79] },
  blocks: [
    { h: 'Why access is O(1)', p: 'The address of element i is base + i × sizeof(element). No walking, no searching: one multiplication and one addition. This is the only structure in the course where random access is genuinely free.' },
    { h: 'Why insert and delete cost O(n)', p: 'There is no gap in contiguous memory. To insert at position k, every element from k to the end shifts one slot right. On average that is n/2 moves, which is O(n). Deleting has the same problem in reverse.' },
    { h: 'Where arrays lose', p: 'The size is fixed when you allocate it. Either you over-allocate and waste memory, or you fill up and have to copy the whole array into a bigger one. The C++ vector on this site exists to hide exactly that copy.', list: [
      'Access by index: O(1)',
      'Search by value: O(n) unsorted, O(log n) sorted with binary search',
      'Insert or delete at the end: O(1) amortised',
      'Insert or delete at the front or middle: O(n)',
    ]},
  ],
  callout: { tone: 'tip', text: 'Before writing a loop, ask whether the array is sorted. If it is, linear search is throwing away information you already have.' },
  code: { title: 'array.cpp', src:
`// Address of an element: base + i * sizeof(int)
int arr[7] = {12, 27, 33, 41, 58, 66, 79};

int& at(int* base, int i) {
    return base[i];          // O(1)
}

// Insert at position k: shift right, then write
void insertAt(int arr[], int& n, int k, int value) {
    for (int i = n; i > k; --i)   // O(n) moves
        arr[i] = arr[i - 1];
    arr[k] = value;
    ++n;
}` },
  facts: {
    head: ['Operation', 'Cost', 'Why'],
    rows: [
      ['Access by index', 'O(1)', 'Address arithmetic'],
      ['Search unsorted', 'O(n)', 'Must scan'],
      ['Search sorted', 'O(log n)', 'Binary search'],
      ['Insert at end', 'O(1)', 'No shift needed'],
      ['Insert at position', 'O(n)', 'Shift the tail'],
      ['Delete at position', 'O(n)', 'Close the gap'],
    ],
  },
},

{
  id: 'memory',
  group: 'foundations',
  label: 'Pointers and memory',
  kicker: 'Lecture 2 · Memory',
  title: 'Pointers: the <em>address</em> is the data',
  lead: 'Linked structures in C++ are built on pointers, so this is the lecture that makes the rest of the course possible. A pointer stores where something lives, not the thing itself.',
  chips: ['Stack vs heap', 'Dereference', 'struct & union'],
  blocks: [
    { h: 'Stack and heap', p: 'Local variables live on the stack and disappear when the function returns. Memory you ask for with new lives on the heap until you delete it. Dynamic structures are dynamic because their size is decided at run time, and that only happens on the heap.' },
    { h: 'Dereferencing', p: 'If p is a pointer, *p is the value at that address and &x is the address of x. The chain of arrows in a linked list is just a value in one node that happens to be the address of the next.' },
    { h: 'struct and union', p: 'A struct groups fields and gives each one its own storage, so the size is the sum of the fields (plus padding). A union makes its fields share the same storage, so the size is the largest field. Same syntax, opposite memory behaviour, which is exactly why the course teaches them together.' },
  ],
  callout: { tone: 'warn', text: 'Every new needs a delete on the same pointer, once. Delete twice or forget once and the bug appears somewhere else entirely.' },
  code: { title: 'pointers.cpp', src:
`struct Node {
    int  data;
    Node* next;
};

Node* head = new Node{10, nullptr};   // heap, lives on
Node* second = new Node{20, nullptr};
head->next = second;                  // link the chain

std::cout << head->next->data;        // 20

delete second;                        // free in reverse order
delete head;` },
  facts: {
    head: ['Concept', 'Meaning', 'Cost'],
    rows: [
      ['new / delete', 'Heap allocation, manual lifetime', 'O(1) typical'],
      ['Stack frame', 'Automatic lifetime', 'Free'],
      ['struct', 'Fields side by side', 'Sum of fields'],
      ['union', 'Fields overlap', 'Largest field'],
      ['Pointer copy', 'Copies an address, not data', 'O(1)'],
    ],
  },
},

{
  id: 'complexity',
  group: 'foundations',
  label: 'Complexity and Big-O',
  kicker: 'Lectures 2 and 3 · Complexity',
  title: 'Big-O: <em>growth</em>, not seconds',
  lead: 'Big-O describes how the work grows as the input grows. It ignores constants and hardware on purpose, so two algorithms can be compared on the same axis no matter what machine they run on.',
  chips: ['Upper bound', 'Time and space', 'Auxiliary space'],
  blocks: [
    { h: 'Reading a loop', p: 'One loop over n items is O(n). Two nested loops over n are O(n²). A loop that halves the range each pass is O(log n). If you can count how many times the inner statement runs as a function of n, you have the complexity.' },
    { h: 'Time and auxiliary space', p: 'Time is the number of basic steps. Auxiliary space is the extra memory the algorithm needs beyond the input. Merge sort is O(n log n) time but O(n) auxiliary space; quick sort is O(n log n) average time and O(log n) space for the recursion. State both, always.' },
    { h: 'The growth order', p: 'From cheapest to most expensive: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ). At n = 1000 the difference between O(log n) and O(n²) is roughly ten operations against a million.' },
  ],
  callout: { tone: 'tip', text: 'Say what the input is. "O(n²)" is meaningless until you say n is the number of elements and not the number of bits in a key.' },
  code: { title: 'growth.cpp', src:
`// O(1)          constant
int first = arr[0];

// O(n)          one pass
for (int i = 0; i < n; ++i) total += arr[i];

// O(n^2)        every pair
for (int i = 0; i < n; ++i)
    for (int j = 0; j < n; ++j) ++count;

// O(log n)      halving
for (int i = n; i > 1; i /= 2) ++steps;

// O(n log n)    n work, log n levels
for (int i = 0; i < n; ++i)      // times
    for (int j = n; j > 1; j /= 2) ++steps;` },
  facts: {
    head: ['Complexity', 'n = 10', 'n = 1,000', 'Example'],
    rows: [
      ['O(1)', '1', '1', 'Array access'],
      ['O(log n)', '≈ 3', '≈ 10', 'Binary search'],
      ['O(n)', '10', '1,000', 'Linear search'],
      ['O(n log n)', '≈ 33', '≈ 10,000', 'Merge sort'],
      ['O(n²)', '100', '1,000,000', 'Bubble sort'],
      ['O(2ⁿ)', '1,024', 'astronomical', 'Naive subset search'],
    ],
  },
},

/* ─────────────── SEARCHING ─────────────── */
{
  id: 'linear-search',
  group: 'searching',
  label: 'Linear search',
  kicker: 'Lecture 4 · Searching',
  title: 'Linear search: <em>check them all</em>',
  lead: 'Walk the array from the first element and stop when you find the value. It is the only option when the data is unsorted, and it is the baseline every other search is measured against.',
  chips: ['O(n)', 'No precondition', 'Works on linked lists'],
  viz: { type: 'cells', algo: 'linearSearch', input: [12, 27, 33, 41, 58, 66, 79], target: 41 },
  blocks: [
    { h: 'How it runs', p: 'Start at index 0. Compare the element with the key. If it matches, return the index. If not, move to the next one. If you reach the end, the key is not there and you return -1. Worst case you compare n times, best case once.' },
    { h: 'When it is the right tool', p: 'Unsorted data, tiny arrays, or a linked list where jumping to the middle is impossible anyway. In those cases the O(n) is not a flaw, it is the price of not having random access.', list: [
      'Comparisons: n in the worst case, n/2 on average for a present key',
      'Auxiliary space: O(1)',
      'Requires no ordering and no random access',
    ]},
  ],
  callout: { tone: 'info', text: 'Linear search is not the slow option. Binary search on unsorted data gives wrong answers, which is worse than slow.' },
  code: { title: 'linear_search.cpp', src:
`int linearSearch(const int arr[], int n, int key) {
    for (int i = 0; i < n; ++i) {
        if (arr[i] == key)
            return i;        // found at i
    }
    return -1;               // not present
}` },
  facts: {
    head: ['Case', 'Comparisons', 'Complexity'],
    rows: [
      ['Best (first element)', '1', 'O(1)'],
      ['Average (present)', '≈ n/2', 'O(n)'],
      ['Worst (absent)', 'n', 'O(n)'],
      ['Auxiliary space', 'none', 'O(1)'],
    ],
  },
},

{
  id: 'binary-search',
  group: 'searching',
  label: 'Binary search',
  kicker: 'Lecture 4 · Searching',
  title: 'Binary search: <em>halve the problem</em>',
  lead: 'On a sorted array, compare with the middle element and throw away the half that cannot contain the key. Thirty comparisons find a value in a billion, because a billion is about two to the thirtieth.',
  chips: ['O(log n)', 'Requires sorted', 'Iterative and recursive'],
  viz: { type: 'cells', algo: 'binarySearch', input: [12, 27, 33, 41, 58, 66, 79], target: 79 },
  blocks: [
    { h: 'The invariant', p: 'Keep two indices, low and high. If the key is in the array at all, it is inside arr[low..high]. Each pass compares the middle element and shrinks the window to the side that can still contain the key. When low passes high, the key is not there.' },
    { h: 'The mid overflow', p: 'mid = (low + high) / 2 overflows on large indices in fixed width integers. Write mid = low + (high - low) / 2 instead. It is the same value, computed safely, and it is the version to put in an exam.' },
    { h: 'Iterative vs recursive', p: 'Both are O(log n) time. The iterative version uses O(1) space. The recursive version uses O(log n) stack space but reads closer to the definition, which is why the course asks you to trace both.' },
  ],
  callout: { tone: 'warn', text: 'Binary search on an unsorted array does not fail loudly. It returns a wrong index, or -1 for a value that is present. Sort first, then search.' },
  code: { title: 'binary_search.cpp', src:
`int binarySearchIterative(const int arr[], int n, int key) {
    int low = 0, high = n - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == key) return mid;
        if (arr[mid] < key)  low  = mid + 1;
        else                 high = mid - 1;
    }
    return -1;
}

int binarySearchRecursive(const int arr[], int low, int high, int key) {
    if (low > high) return -1;
    int mid = low + (high - low) / 2;
    if (arr[mid] == key) return mid;
    if (arr[mid] < key)
        return binarySearchRecursive(arr, mid + 1, high, key);
    return binarySearchRecursive(arr, low, mid - 1, key);
}` },
  facts: {
    head: ['Case', 'Comparisons', 'Complexity'],
    rows: [
      ['Best (middle element)', '1', 'O(1)'],
      ['Average and worst', '⌈log₂ n⌉', 'O(log n)'],
      ['Iterative space', 'none', 'O(1)'],
      ['Recursive space', 'log n frames', 'O(log n)'],
      ['Precondition', 'sorted, random access', ''],
    ],
  },
},

/* ─────────────── SORTING ─────────────── */
{
  id: 'bubble',
  group: 'sorting',
  label: 'Bubble sort',
  kicker: 'Lecture 5 · Elementary sorting',
  title: 'Bubble sort: <em>swap the neighbours</em>',
  lead: 'Compare each pair of neighbours and swap them when they are out of order. After one full pass the largest element has bubbled to the end, so the next pass can stop one place earlier.',
  chips: ['O(n²)', 'Stable', 'In place'],
  viz: { type: 'bars', algo: 'bubble', input: [5, 2, 4, 1, 8, 3] },
  blocks: [
    { h: 'Core idea', p: 'Repeated passes over the array. Each pass compares arr[j] with arr[j+1] and swaps when the left one is bigger. The pass boundary shrinks by one each time because the tail is already in final position.' },
    { h: 'The early exit', p: 'Keep a swapped flag. If a whole pass makes no swap, the array is already sorted and you stop. That makes the best case O(n) on nearly sorted data, which is the one thing bubble sort does well.' },
    { h: 'Where it stands', p: 'Worst and average O(n²), best O(n), auxiliary space O(1), stable because equal elements never jump over each other. In practice it is a teaching algorithm, not a tool.' },
  ],
  callout: { tone: 'tip', text: 'Trace it on paper once with {5, 2, 4, 1}. If you can predict the array after pass two, you understand the loop.' },
  code: { title: 'bubble_sort.cpp', src:
`void bubbleSort(int arr[], int n) {
    for (int pass = 0; pass < n - 1; ++pass) {
        bool swapped = false;
        for (int j = 0; j < n - 1 - pass; ++j) {
            if (arr[j] > arr[j + 1]) {
                std::swap(arr[j], arr[j + 1]);
                swapped = true;
            }
        }
        if (!swapped) break;   // already sorted
    }
}` },
  facts: {
    head: ['Case', 'Time', 'Space', 'Stable'],
    rows: [
      ['Best (sorted)', 'O(n)', 'O(1)', 'Yes'],
      ['Average', 'O(n²)', 'O(1)', 'Yes'],
      ['Worst (reversed)', 'O(n²)', 'O(1)', 'Yes'],
      ['Swaps', 'up to n(n-1)/2', '', ''],
    ],
  },
},

{
  id: 'selection',
  group: 'sorting',
  label: 'Selection sort',
  kicker: 'Lecture 5 · Elementary sorting',
  title: 'Selection sort: <em>pick the smallest</em>',
  lead: 'Scan the unsorted part, find the smallest element, and swap it into the first unsorted slot. One swap per pass, which makes it the cheapest elementary sort when writing is expensive.',
  chips: ['O(n²)', 'Not stable', 'Fewest swaps'],
  viz: { type: 'bars', algo: 'selection', input: [5, 2, 4, 1, 8, 3] },
  blocks: [
    { h: 'Core idea', p: 'For i from 0 to n-2, find the index of the minimum in arr[i..n-1] and swap it with arr[i]. The sorted region grows from the left and is final: once placed, an element never moves again.' },
    { h: 'Why it is not stable', p: 'The long distance swap can throw an equal element behind another equal one. Sorting {2a, 2b, 1} puts 1 first and the two 2s end up reversed, so selection sort cannot be used where equal keys must keep their order.' },
    { h: 'Comparisons never stop', p: 'Even on a sorted array it still scans the whole unsorted region, so best and worst are both O(n²) comparisons. What it saves is writes: at most n-1 swaps, against up to n² for bubble sort.' },
  ],
  callout: { tone: 'info', text: 'If the cost you care about is moving data, selection sort wins among the elementary sorts. If it is comparisons, it loses.' },
  code: { title: 'selection_sort.cpp', src:
`void selectionSort(int arr[], int n) {
    for (int i = 0; i < n - 1; ++i) {
        int minIdx = i;
        for (int j = i + 1; j < n; ++j)
            if (arr[j] < arr[minIdx]) minIdx = j;
        if (minIdx != i) std::swap(arr[i], arr[minIdx]);
    }
}` },
  facts: {
    head: ['Case', 'Time', 'Space', 'Stable'],
    rows: [
      ['Best', 'O(n²)', 'O(1)', 'No'],
      ['Average', 'O(n²)', 'O(1)', 'No'],
      ['Worst', 'O(n²)', 'O(1)', 'No'],
      ['Swaps', 'at most n-1', '', ''],
    ],
  },
},

{
  id: 'insertion',
  group: 'sorting',
  label: 'Insertion sort',
  kicker: 'Sorting · Elementary',
  title: 'Insertion sort: <em>deal into a hand</em>',
  lead: 'Take the next element and slide it left into place, the way you sort playing cards. On nearly sorted data it barely moves anything, which is why real libraries still use it for small runs.',
  chips: ['O(n²)', 'Stable', 'O(n) on nearly sorted'],
  viz: { type: 'bars', algo: 'insertion', input: [5, 2, 4, 1, 8, 3] },
  blocks: [
    { h: 'Core idea', p: 'The left part of the array is always sorted. Take the element at i, hold it in a key variable, and shift larger elements right until the gap is where the key belongs. Write it there.' },
    { h: 'Why it is fast on nearly sorted data', p: 'Each element only moves past the elements that are actually bigger than it. If the array is already sorted the inner loop never runs and the whole sort is one pass, O(n).' },
    { h: 'The hybrid trick', p: 'Because the inner loop is so tight for small n, production sorts switch to insertion sort for runs under about 16 elements. Merge sort and quick sort both do this at the bottom of their recursion.' },
  ],
  callout: { tone: 'tip', text: 'Insertion sort is the one elementary sort worth knowing well. It is stable, in place, adaptive, and it shows up inside bigger algorithms.' },
  code: { title: 'insertion_sort.cpp', src:
`void insertionSort(int arr[], int n) {
    for (int i = 1; i < n; ++i) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];   // shift right
            --j;
        }
        arr[j + 1] = key;          // drop into the gap
    }
}` },
  facts: {
    head: ['Case', 'Time', 'Space', 'Stable'],
    rows: [
      ['Best (sorted)', 'O(n)', 'O(1)', 'Yes'],
      ['Average', 'O(n²)', 'O(1)', 'Yes'],
      ['Worst (reversed)', 'O(n²)', 'O(1)', 'Yes'],
      ['Shifts', 'up to n(n-1)/2', '', ''],
    ],
  },
},

{
  id: 'merge',
  group: 'sorting',
  label: 'Merge sort',
  kicker: 'Sorting · Divide and conquer',
  title: 'Merge sort: <em>split, then merge</em>',
  lead: 'Split the array in half, sort each half, then merge the two sorted halves in one linear pass. The recursion depth is log n and each level does n work, so the total is n log n.',
  chips: ['O(n log n)', 'Stable', 'O(n) space'],
  viz: { type: 'bars', algo: 'merge', input: [5, 2, 4, 1, 8, 3] },
  blocks: [
    { h: 'Core idea', p: 'Divide until each piece has one element, because a single element is sorted by definition. Then merge pairs of sorted pieces by repeatedly taking the smaller front element.' },
    { h: 'Why the merge is easy', p: 'Both halves are already sorted, so the smallest remaining element is always at the front of one of the two. One comparison per output element, no backtracking. That linear merge is the whole trick.' },
    { h: 'The price', p: 'The merge needs a temporary buffer of size n, so auxiliary space is O(n). Time is O(n log n) in every case, best and worst alike, which makes it the predictable choice when you cannot risk a bad input.' },
  ],
  callout: { tone: 'info', text: 'Merge sort is stable and always O(n log n). Quick sort is usually faster in practice but can degrade to O(n²).' },
  code: { title: 'merge_sort.cpp', src:
`void merge(int a[], int l, int m, int r) {
    std::vector<int> tmp;
    int i = l, j = m + 1;
    while (i <= m && j <= r)
        tmp.push_back(a[i] <= a[j] ? a[i++] : a[j++]);
    while (i <= m) tmp.push_back(a[i++]);
    while (j <= r) tmp.push_back(a[j++]);
    for (int k = 0; k < (int)tmp.size(); ++k) a[l + k] = tmp[k];
}

void mergeSort(int a[], int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(a, l, m);
    mergeSort(a, m + 1, r);
    merge(a, l, m, r);
}` },
  facts: {
    head: ['Case', 'Time', 'Space', 'Stable'],
    rows: [
      ['Best', 'O(n log n)', 'O(n)', 'Yes'],
      ['Average', 'O(n log n)', 'O(n)', 'Yes'],
      ['Worst', 'O(n log n)', 'O(n)', 'Yes'],
      ['Levels of recursion', 'log₂ n', '', ''],
    ],
  },
},

{
  id: 'quick',
  group: 'sorting',
  label: 'Quick sort',
  kicker: 'Sorting · Divide and conquer',
  title: 'Quick sort: <em>the pivot is home</em>',
  lead: 'Choose a pivot, partition everything smaller to its left and larger to its right, then sort the two sides. The pivot lands in its final position after every partition, which is why no merge step is needed.',
  chips: ['O(n log n) avg', 'In place', 'Not stable'],
  viz: { type: 'bars', algo: 'quick', input: [5, 2, 4, 1, 8, 3] },
  blocks: [
    { h: 'Core idea', p: 'Partition around a pivot: two pointers walk inward, swapping elements that are on the wrong side. When they cross, the pivot is swapped into the crossing point and is finished forever. Recurse on the left and right parts.' },
    { h: 'Why it works', p: 'After a partition, everything left of the pivot is smaller and everything right is larger, so the pivot is in the position it would occupy in the final sorted array. Each recursion step fixes at least one element permanently.' },
    { h: 'The bad case', p: 'If the pivot is always the smallest or largest element, the split is 1 and n-1 and the recursion becomes n levels deep, which is O(n²) time and O(n) stack. That happens on already sorted input with a first-element pivot. Random or median-of-three pivots make it vanishingly unlikely.' },
  ],
  callout: { tone: 'warn', text: 'On sorted input, a naive quick sort is at its worst. This is the question that catches people in exams and in interviews.' },
  code: { title: 'quick_sort.cpp', src:
`int partition(int a[], int low, int high) {
    int pivot = a[high];
    int i = low - 1;
    for (int j = low; j < high; ++j) {
        if (a[j] <= pivot) {
            ++i;
            std::swap(a[i], a[j]);
        }
    }
    std::swap(a[i + 1], a[high]);
    return i + 1;
}

void quickSort(int a[], int low, int high) {
    if (low >= high) return;
    int p = partition(a, low, high);
    quickSort(a, low, p - 1);
    quickSort(a, p + 1, high);
}` },
  facts: {
    head: ['Case', 'Time', 'Space', 'Stable'],
    rows: [
      ['Best', 'O(n log n)', 'O(log n)', 'No'],
      ['Average', 'O(n log n)', 'O(log n)', 'No'],
      ['Worst (sorted + bad pivot)', 'O(n²)', 'O(n)', 'No'],
      ['Partitions per level', 'n work', '', ''],
    ],
  },
},

/* ─────────────── LINKED LISTS ─────────────── */
{
  id: 'linked-list',
  group: 'lists',
  label: 'Singly linked list',
  kicker: 'Lecture 9 · Linked lists',
  title: 'Linked list: <em>nodes in a chain</em>',
  lead: 'Each element lives in its own node with the data and a pointer to the next node. Nothing is contiguous, so there is no index arithmetic, but there is also no shifting when you insert or delete.',
  chips: ['O(1) insert at head', 'O(n) search', 'Dynamic size'],
  viz: { type: 'list', algo: 'listOps', input: [10, 20, 30, 40] },
  blocks: [
    { h: 'The node', p: 'A node holds two things: the value, and a pointer to the next node. The list itself is just a head pointer. When next is nullptr you have reached the end, and an empty list is a head that is nullptr.' },
    { h: 'Insertion is pointer surgery', p: 'Insert at the head: point the new node at the old head, then move head. Two writes, O(1), no matter how long the list is. Insert at position k: walk to k-1, then rewire two pointers. That walk is the O(n) part.' },
    { h: 'What you give up', p: 'There is no way to jump to element k. Reaching the k-th node costs k steps, and a search is always O(n) even if the list is sorted, because you cannot bisect a chain. This is the trade the whole chapter is about.', list: [
      'Insert or delete at the head: O(1)',
      'Insert or delete after a known node: O(1)',
      'Search or access by position: O(n)',
      'Auxiliary space for the links: O(n)',
    ]},
  ],
  callout: { tone: 'warn', text: 'Always check for nullptr before dereferencing next. The classic linked list crash is walking one node too far at the tail.' },
  code: { title: 'singly_linked.cpp', src:
`struct Node {
    int   data;
    Node* next;
};

// insert at the beginning: O(1)
Node* insertAtBeginning(Node* head, int value) {
    return new Node{value, head};
}

// delete the first node holding key: O(n)
Node* deleteValue(Node* head, int key) {
    if (!head) return nullptr;
    if (head->data == key) {
        Node* dead = head;
        head = head->next;
        delete dead;
        return head;
    }
    Node* cur = head;
    while (cur->next && cur->next->data != key)
        cur = cur->next;
    if (cur->next) {
        Node* dead = cur->next;
        cur->next = dead->next;
        delete dead;
    }
    return head;
}` },
  facts: {
    head: ['Operation', 'Array', 'Linked list'],
    rows: [
      ['Access by index', 'O(1)', 'O(n)'],
      ['Search by value', 'O(n)', 'O(n)'],
      ['Insert at head', 'O(n)', 'O(1)'],
      ['Insert at tail', 'O(1)*', 'O(n) or O(1) with tail'],
      ['Delete a known node', 'O(n)', 'O(1)'],
      ['Memory overhead', 'none', 'one pointer per node'],
    ],
  },
},

{
  id: 'doubly-circular',
  group: 'lists',
  label: 'Doubly and circular',
  kicker: 'Lecture 9 · Linked list variants',
  title: 'Doubly and <em>circular</em> lists',
  lead: 'A doubly linked list adds a prev pointer, so you can walk backwards and delete a node without knowing its predecessor. A circular list makes the last node point back to the first, which removes the special case at the end.',
  chips: ['prev pointer', 'tail in O(1)', 'No nullptr at the end'],
  viz: { type: 'list', algo: 'doublyOps', input: [10, 20, 30, 40], doubly: true },
  blocks: [
    { h: 'Doubly linked', p: 'Each node stores next and prev. Deleting a node becomes O(1) once you hold it, because you have the predecessor without a walk. The cost is one extra pointer per node and more pointer writes to keep both directions consistent.' },
    { h: 'Circular', p: 'The last node points to the head instead of nullptr, and in a doubly circular list the head points back at the last. Traversal stops when you come back to where you started, not when you hit null. Round robin scheduling and music repeat are the natural fits.' },
    { h: 'Choosing one', p: 'Need backward traversal or frequent deletion of known nodes: doubly. Need a ring or repeated cycling: circular. Need minimum memory per node: singly.' },
  ],
  callout: { tone: 'tip', text: 'In a circular list, the loop condition is cur != head, not cur != nullptr. Getting that wrong is an infinite loop.' },
  code: { title: 'doubly_linked.cpp', src:
`struct DNode {
    int    data;
    DNode* next;
    DNode* prev;
};

// delete a node you already hold: O(1)
void removeNode(DNode*& head, DNode* target) {
    if (target->prev) target->prev->next = target->next;
    else              head = target->next;
    if (target->next) target->next->prev = target->prev;
    delete target;
}` },
  facts: {
    head: ['List type', 'Pointers per node', 'Backward walk', 'Delete known node'],
    rows: [
      ['Singly', '1 (next)', 'No', 'O(n)'],
      ['Doubly', '2 (next, prev)', 'Yes', 'O(1)'],
      ['Circular singly', '1, last points to head', 'No', 'O(n)'],
      ['Circular doubly', '2, head and tail linked', 'Yes', 'O(1)'],
    ],
  },
},

/* ─────────────── STACKS, QUEUES, HASHING ─────────────── */
{
  id: 'stack',
  group: 'linear',
  label: 'Stacks',
  kicker: 'Lecture 10 · Linear structures',
  title: 'Stack: <em>last in, first out</em>',
  lead: 'A stack allows access at one end only. Push adds to the top, pop removes from the top, and peek reads the top without removing it. Every operation is O(1).',
  chips: ['LIFO', 'O(1) push/pop', 'Array or linked'],
  viz: { type: 'stack', algo: 'stackOps', input: [14, 7, 23] },
  blocks: [
    { h: 'The discipline is the point', p: 'A stack is defined by what it forbids. You cannot reach the second element without removing the first. That restriction is what makes the implementation trivial and the behaviour predictable.' },
    { h: 'Two implementations', p: 'An array stack keeps a top index and grows to capacity, or a dynamic array grows itself. A linked stack pushes and pops at the head, which never needs resizing. Both give O(1) push and pop; the array is more cache friendly, the linked version never runs out.' },
    { h: 'Where stacks appear', p: 'Undo in an editor, the call stack of a running program, checking balanced brackets, and converting infix expressions to postfix. The recursion in merge sort and quick sort is itself a stack.' },
  ],
  callout: { tone: 'warn', text: 'Popping an empty stack is an underflow. Check isEmpty before pop, and check isFull on a fixed array stack.' },
  code: { title: 'stack.cpp', src:
`class ArrayStack {
    static const int CAP = 100;
    int data[CAP];
    int top = -1;
public:
    bool isEmpty() const { return top == -1; }
    bool isFull()  const { return top == CAP - 1; }

    void push(int value) {
        if (isFull()) throw std::overflow_error("full");
        data[++top] = value;             // O(1)
    }
    int pop() {
        if (isEmpty()) throw std::underflow_error("empty");
        return data[top--];              // O(1)
    }
    int peek() const { return data[top]; }
};` },
  facts: {
    head: ['Operation', 'Array stack', 'Linked stack'],
    rows: [
      ['push', 'O(1)', 'O(1)'],
      ['pop', 'O(1)', 'O(1)'],
      ['peek', 'O(1)', 'O(1)'],
      ['Capacity', 'fixed or resized', 'unbounded'],
      ['Memory', 'one block', 'one pointer per node'],
    ],
  },
},

{
  id: 'queue',
  group: 'linear',
  label: 'Queues',
  kicker: 'Lecture 10 · Linear structures',
  title: 'Queue: <em>first in, first out</em>',
  lead: 'A queue adds at the back and removes from the front, like a line at a printer. Both ends move, so an array implementation has to be circular or it wastes the space it frees.',
  chips: ['FIFO', 'O(1) enqueue/dequeue', 'Circular buffer'],
  viz: { type: 'queue', algo: 'queueOps', input: [5, 8, 13], cap: 8 },
  blocks: [
    { h: 'The circular fix', p: 'With head and tail indices, a naive array queue slides forward until tail hits the end and then reports full while the front half is empty. Wrapping both indices with (i + 1) % capacity reuses that space. That is the circular queue.' },
    { h: 'Linked queue', p: 'Keep head and tail pointers. Enqueue creates a node after tail, dequeue removes the head. Both O(1), no capacity limit, but one pointer per element.' },
    { h: 'Where queues appear', p: 'Print spoolers, task scheduling, breadth first search, and any producer consumer buffer. A deque generalises both ends and can act as a stack or a queue.' },
  ],
  callout: { tone: 'info', text: 'A full circular queue is not tail == capacity. It is (tail + 1) % capacity == head, because one slot is kept free to tell full from empty.' },
  code: { title: 'queue.cpp', src:
`class CircularQueue {
    static const int CAP = 8;
    int data[CAP];
    int head = 0, tail = 0;
public:
    bool isEmpty() const { return head == tail; }
    bool isFull()  const { return (tail + 1) % CAP == head; }

    bool enqueue(int value) {
        if (isFull()) return false;
        data[tail] = value;
        tail = (tail + 1) % CAP;         // wrap
        return true;
    }
    bool dequeue(int& out) {
        if (isEmpty()) return false;
        out = data[head];
        head = (head + 1) % CAP;         // wrap
        return true;
    }
};` },
  facts: {
    head: ['Operation', 'Circular array', 'Linked queue'],
    rows: [
      ['enqueue', 'O(1)', 'O(1)'],
      ['dequeue', 'O(1)', 'O(1)'],
      ['front', 'O(1)', 'O(1)'],
      ['Capacity', 'fixed, reusable', 'unbounded'],
      ['Wasted slot', 'one, to detect full', 'none'],
    ],
  },
},

{
  id: 'hash-table',
  group: 'linear',
  label: 'Hash tables',
  kicker: 'Lecture 10 · Hashing',
  title: 'Hash tables: <em>compute the address</em>',
  lead: 'A hash function turns a key into an array index, so lookup skips the search entirely. Average O(1), worst O(n) when every key lands in the same bucket.',
  chips: ['O(1) average', 'Collisions', 'Load factor'],
  viz: { type: 'hash', algo: 'hashOps', input: [15, 11, 27, 8, 12], cap: 7 },
  blocks: [
    { h: 'Hash and index', p: 'index = key % capacity. For capacity 7, key 15 lands in bucket 1 and key 27 also lands in bucket 6. Two keys, one slot: that is a collision, and it is normal, not an error.' },
    { h: 'Handling collisions', p: 'Separate chaining keeps a small list in each bucket and appends the colliding key. Open addressing instead probes forward to the next free slot, which needs care on delete so it does not break the probe chain.', list: [
      'Chaining: simple, buckets can grow, extra pointer per entry',
      'Linear probing: cache friendly, but clusters form',
      'Load factor = entries / buckets, keep it under about 0.75',
    ]},
    { h: 'What makes a good hash', p: 'It must be fast, deterministic, and spread keys evenly. A poor function collapses to a linked list and every operation becomes O(n), which is exactly the worst case the table is supposed to avoid.' },
  ],
  callout: { tone: 'warn', text: 'Resizing rehashes every key, because the modulo changes. That is why the cost is amortised O(1) rather than O(1) every single insert.' },
  code: { title: 'hash_table.cpp', src:
`const int CAP = 7;

int hashKey(int key) { return key % CAP; }

struct Entry { int key; Entry* next; };

Entry* table[CAP] = {nullptr};

void insert(int key) {
    int h = hashKey(key);
    table[h] = new Entry{key, table[h]};   // chain at the front
}

bool contains(int key) {
    for (Entry* e = table[hashKey(key)]; e; e = e->next)
        if (e->key == key) return true;    // O(1) average
    return false;
}` },
  facts: {
    head: ['Case', 'Time', 'When'],
    rows: [
      ['Search, average', 'O(1)', 'Good hash, low load factor'],
      ['Search, worst', 'O(n)', 'Every key collides'],
      ['Insert, average', 'O(1)', 'Amortised with resizing'],
      ['Space', 'O(n)', 'Table plus chains'],
      ['Load factor', '≤ 0.75', 'Resize past this'],
    ],
  },
},

/* ─────────────── NON-LINEAR ─────────────── */
{
  id: 'trees',
  group: 'nonlinear',
  label: 'Trees and BSTs',
  kicker: 'Lecture 10 · Non-linear structures',
  title: 'Trees: <em>hierarchy you can search</em>',
  lead: 'A tree gives each node children, which turns a flat collection into a hierarchy. A binary search tree orders that hierarchy so that every comparison throws away a whole subtree.',
  chips: ['O(log n) balanced', 'Traversals', 'Hierarchy'],
  viz: { type: 'tree', algo: 'bstInsert', input: [50, 30, 70, 20, 40, 60, 80] },
  blocks: [
    { h: 'The vocabulary', p: 'The top node is the root. A node with no children is a leaf. The depth of a node is how many edges separate it from the root, and the height of the tree is the deepest depth. A binary tree allows at most two children per node.' },
    { h: 'Why a BST is fast', p: 'Left subtree smaller, right subtree larger, at every node. Searching compares once per level, so the cost is the height. In a balanced tree the height is log n; in a chain of sorted inserts it is n, which is the degenerate case to watch for.' },
    { h: 'The three depth-first traversals', p: 'Inorder visits left, node, right and returns the values in sorted order, which is the property exams love. Preorder visits node first, useful for copying a tree. Postorder visits the node last, useful for deleting a tree bottom up.' },
  ],
  callout: { tone: 'warn', text: 'Inserting already sorted data into a plain BST builds a linked list. That is why self-balancing trees exist.' },
  code: { title: 'bst.cpp', src:
`struct TreeNode {
    int value;
    TreeNode* left  = nullptr;
    TreeNode* right = nullptr;
};

TreeNode* insert(TreeNode* root, int value) {
    if (!root) return new TreeNode{value};
    if (value < root->value) root->left  = insert(root->left,  value);
    else if (value > root->value) root->right = insert(root->right, value);
    return root;
}

void inorder(TreeNode* root) {          // sorted output
    if (!root) return;
    inorder(root->left);
    std::cout << root->value << ' ';
    inorder(root->right);
}` },
  facts: {
    head: ['Operation', 'Balanced', 'Degenerate'],
    rows: [
      ['Search', 'O(log n)', 'O(n)'],
      ['Insert', 'O(log n)', 'O(n)'],
      ['Delete', 'O(log n)', 'O(n)'],
      ['Inorder traversal', 'O(n)', 'O(n)'],
      ['Space', 'O(n)', 'O(n)'],
    ],
  },
},

{
  id: 'graphs',
  group: 'nonlinear',
  label: 'Graphs',
  kicker: 'Lecture 10 · Non-linear structures',
  title: 'Graphs: <em>anything connected</em>',
  lead: 'A graph is a set of vertices and the edges between them. Where a tree allows one parent, a graph allows any connection, which is why it models roads, networks and course prerequisites.',
  chips: ['Adjacency list', 'BFS and DFS', 'O(V + E)'],
  blocks: [
    { h: 'Two ways to store it', p: 'An adjacency matrix is a V by V grid of booleans, O(V²) memory but O(1) to test one edge. An adjacency list stores each vertex with a list of neighbours, O(V + E) memory, which is the right choice for sparse graphs.' },
    { h: 'Breadth first and depth first', p: 'BFS uses a queue and explores level by level, which finds the shortest path in an unweighted graph. DFS uses a stack, or recursion, and dives as deep as it can before backing up, which suits cycle detection and topological ordering.' },
    { h: 'Directed and weighted', p: 'An edge can have a direction (a prerequisite points one way) and a weight (a distance or a cost). Weighted shortest paths need Dijkstra rather than BFS, because the cheapest route is no longer the one with fewest edges.' },
  ],
  callout: { tone: 'info', text: 'Both traversals are O(V + E) with an adjacency list. Mark vertices as visited the moment you enqueue or push them, or a cycle will loop forever.' },
  code: { title: 'graph.cpp', src:
`std::vector<std::vector<int>> adj;   // adjacency list

void bfs(int start) {
    std::vector<bool> seen(adj.size(), false);
    std::queue<int> q;
    seen[start] = true;
    q.push(start);
    while (!q.empty()) {
        int v = q.front(); q.pop();
        for (int nb : adj[v])
            if (!seen[nb]) { seen[nb] = true; q.push(nb); }
    }
}` },
  facts: {
    head: ['Storage', 'Memory', 'Edge test', 'Best for'],
    rows: [
      ['Adjacency matrix', 'O(V²)', 'O(1)', 'Dense graphs'],
      ['Adjacency list', 'O(V + E)', 'O(degree)', 'Sparse graphs'],
      ['BFS traversal', 'O(V + E)', '', 'Shortest unweighted path'],
      ['DFS traversal', 'O(V + E)', '', 'Cycles, ordering'],
    ],
  },
},

/* ─────────────── REFERENCE ─────────────── */
{
  id: 'cheat',
  group: 'reference',
  label: 'Complexity cheat sheet',
  kicker: 'Reference',
  title: 'Every cost, <em>one table</em>',
  lead: 'The whole course on a page. Learn the pattern rather than the rows: contiguous and sorted means O(1) access and O(log n) search; chained means O(1) insert and O(n) search.',
  chips: ['Big-O', 'Space', 'Stability'],
  blocks: [
    { h: 'How to read it', p: 'n is the number of elements. Space is auxiliary space, the extra memory beyond the input. Stable means equal keys keep their original relative order after sorting.' },
    { h: 'The three questions', p: 'Any structure question reduces to these: how do I find something, how do I add something, and how do I remove something. Answer those three and the rest follows.' },
  ],
  facts: {
    head: ['Algorithm', 'Best', 'Average', 'Worst', 'Space', 'Stable'],
    rows: [
      ['Linear search', 'O(1)', 'O(n)', 'O(n)', 'O(1)', 'n/a'],
      ['Binary search', 'O(1)', 'O(log n)', 'O(log n)', 'O(1)', 'n/a'],
      ['Bubble sort', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', 'Yes'],
      ['Selection sort', 'O(n²)', 'O(n²)', 'O(n²)', 'O(1)', 'No'],
      ['Insertion sort', 'O(n)', 'O(n²)', 'O(n²)', 'O(1)', 'Yes'],
      ['Merge sort', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n)', 'Yes'],
      ['Quick sort', 'O(n log n)', 'O(n log n)', 'O(n²)', 'O(log n)', 'No'],
      ['Linked list search', 'O(1)', 'O(n)', 'O(n)', 'O(1)', 'n/a'],
      ['Linked list insert at head', 'O(1)', 'O(1)', 'O(1)', 'O(1)', 'n/a'],
      ['Stack push and pop', 'O(1)', 'O(1)', 'O(1)', 'O(1)', 'n/a'],
      ['Queue enqueue and dequeue', 'O(1)', 'O(1)', 'O(1)', 'O(1)', 'n/a'],
      ['Hash table search', 'O(1)', 'O(1)', 'O(n)', 'O(n)', 'n/a'],
      ['BST search', 'O(log n)', 'O(log n)', 'O(n)', 'O(1)', 'n/a'],
      ['Graph BFS and DFS', 'O(V+E)', 'O(V+E)', 'O(V+E)', 'O(V)', 'n/a'],
    ],
  },
  callout: { tone: 'tip', text: 'If an exam asks which sort to use: small or nearly sorted, insertion. Guaranteed worst case, merge. Speed in practice with average data, quick. Minimum writes, selection.' },
},

{
  id: 'practice',
  group: 'reference',
  label: 'Practice questions',
  kicker: 'Revision',
  title: 'Check <em>yourself</em>',
  lead: 'The kind of question that shows up in the course revision sheets. Answer first, then open the answer.',
  chips: ['Choose the structure', 'Trace the code', 'Complexity'],
  blocks: [
    { h: 'How to answer a structure question', p: 'Say what you are doing to the data: finding something, adding something, or removing something. Then say where the data has to live for that to be cheap. Most exam answers lose marks by naming a structure without naming the cost.' },
    { h: 'How to answer a tracing question', p: 'Write the array after each pass, not the values you compared. The marker is checking that the state is right, and a correct final array with no working does not show that you traced anything.' },
    { h: 'How to answer a complexity question', p: 'Name n first, count the operations inside the deepest loop, then drop constants. If there is a recursive call, write the recurrence and say what the depth is.' },
  ],
  quiz: [
    { q: 'Undo the last edit in a text editor.', a: 'Stack. The most recent action is the first one undone, which is last in first out.' },
    { q: 'Process print jobs in arrival order.', a: 'Queue. First job in is the first job out, and both ends move.' },
    { q: 'Store exam marks so a student number gives direct access.', a: 'Array. Index arithmetic gives O(1) access, and student numbers are dense enough to index.' },
    { q: 'Model prerequisites between courses.', a: 'Directed graph. A course points to the courses that require it, and the edges are one way.' },
    { q: 'Represent university departments as a hierarchy.', a: 'Tree. One parent per department, no cycles, and the root is the university.' },
    { q: 'Can an array implement a stack?', a: 'Yes. Keep a top index, push at ++top, pop at top--. Both O(1), bounded by the array capacity.' },
    { q: 'Which search needs sorted input, and what does it cost?', a: 'Binary search. O(log n) comparisons, and it silently gives wrong answers if the data is not sorted.' },
    { q: 'Why is quick sort O(n²) on already sorted data?', a: 'With a first or last element pivot, every partition splits into 1 and n-1, so the recursion is n levels deep.' },
  ],
},

];

/* topics in course order, home first */
const ORDER = ['home', ...TOPICS.map(t => t.id)];

/* ============================================================
   MORE WAYS TO WRITE IT
   Every topic shows the same algorithm three ways: the C++ you
   write in the exam, plain pseudocode you can copy onto a sheet,
   and Python. Same steps, same cost, different clothes.
   ============================================================ */

const CODE_MORE = {};

Object.assign(CODE_MORE, {
  arrays: [
    { label: 'Pseudocode', title: 'array.pseudo', lang: 'pseudo', src:
`// an array is one contiguous block of n cells
address(i) = base + i * sizeof(int)

access(i):      return block[i]              // O(1)
search(x):      for i = 0 to n-1
                  if block[i] = x then return i
                return -1                    // O(n)

insert(k, x):   for i = n down to k+1        // shift the tail right
                  block[i] = block[i-1]
                block[k] = x
                n = n + 1                    // O(n) moves

delete(k):      for i = k to n-2              // close the gap
                  block[i] = block[i+1]
                n = n - 1                    // O(n) moves` },
    { label: 'Python', title: 'array.py', lang: 'py', src:
`block = [12, 27, 33, 41, 58, 66, 79]

def access(i):
    return block[i]                    # O(1): one multiply, one add

def insert_at(k, value):
    block.append(None)                 # make room at the end
    for i in range(len(block) - 1, k, -1):
        block[i] = block[i - 1]        # shift the tail right
    block[k] = value                   # O(n) moves

def delete_at(k):
    for i in range(k, len(block) - 1):
        block[i] = block[i + 1]        # close the gap
    block.pop()                        # O(n) moves` },
  ],

  memory: [
    { label: 'Pseudocode', title: 'pointers.pseudo', lang: 'pseudo', src:
`// a pointer stores an address, not a value
p = address of x

*p            // follow the pointer and read x
&x            // the address of x

// stack: fixed size, freed automatically when the call returns
// heap:  asked for at run time, freed by you

new Node(value)   // heap allocation, O(1)
delete p      // free it, then p dangles: set p = null` },
    { label: 'Python', title: 'pointers.py', lang: 'py', src:
`# Python has no pointer syntax, but the same two ideas exist
x = 41
p = x              # p and x name the same int object

class Node:
    def __init__(self, value, nxt=None):
        self.value = value
        self.next = nxt    # a reference is a pointer you cannot do arithmetic on

a = Node(10)
b = Node(20, a)        # b.next points at a
b.next = None          # dropping the last reference frees a` },
  ],

  complexity: [
    { label: 'Pseudocode', title: 'growth.pseudo', lang: 'pseudo', src:
`count how many steps each loop runs

constant(n):   return 1                       // O(1)
linear(n):     total = 0
               for i = 1 to n: total = total + 1
               return total                   // O(n)
quadratic(n):  total = 0
               for i = 1 to n
                 for j = 1 to n
                   total = total + 1
               return total                   // O(n^2)
halving(n):    steps = 0
               while n > 1
                 n = n / 2
                 steps = steps + 1
               return steps                   // O(log n)` },
    { label: 'Python', title: 'growth.py', lang: 'py', src:
`def linear(n):
    total = 0
    for _ in range(n):
        total += 1
    return total            # n steps: O(n)

def quadratic(n):
    total = 0
    for _ in range(n):
        for _ in range(n):
            total += 1
    return total            # n * n steps: O(n^2)

def halving(n):
    steps = 0
    while n > 1:
        n //= 2
        steps += 1
    return steps            # log2(n) steps: O(log n)` },
  ],

  'linear-search': [
    { label: 'Pseudocode', title: 'linear_search.pseudo', lang: 'pseudo', src:
`linearSearch(A, n, target):
  for i = 0 to n-1
    if A[i] = target then return i      // found
  return -1                             // not present

// best case 1 comparison, worst case n: O(n)
// works on unsorted data, needs no order` },
    { label: 'Python', title: 'linear_search.py', lang: 'py', src:
`def linear_search(arr, target):
    for i, value in enumerate(arr):
        if value == target:
            return i          # best case: first element
    return -1                 # worst case: n comparisons, O(n)

print(linear_search([12, 27, 33, 41, 58, 66, 79], 41))   # 3` },
  ],

  'binary-search': [
    { label: 'Pseudocode', title: 'binary_search.pseudo', lang: 'pseudo', src:
`binarySearch(A, n, target):        // A must be sorted
  lo = 0
  hi = n - 1
  while lo <= hi
    mid = lo + (hi - lo) / 2
    if A[mid] = target then return mid
    if A[mid] < target then lo = mid + 1     // discard the left half
    else hi = mid - 1                        // discard the right half
  return -1                                  // window is empty

// each comparison halves the window: O(log n)` },
    { label: 'Python', title: 'binary_search.py', lang: 'py', src:
`def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            lo = mid + 1        # throw away the left half
        else:
            hi = mid - 1        # throw away the right half
    return -1                   # 7 items, at most 3 comparisons: O(log n)` },
  ],

  bubble: [
    { label: 'Pseudocode', title: 'bubble.pseudo', lang: 'pseudo', src:
`bubbleSort(A, n):
  for pass = 1 to n-1
    swapped = false
    for j = 0 to n-1-pass
      if A[j] > A[j+1] then
        swap A[j], A[j+1]
        swapped = true
    if swapped = false then stop      // already sorted: best case O(n)
  // worst case O(n^2), stable, in place` },
    { label: 'Python', title: 'bubble.py', lang: 'py', src:
`def bubble_sort(arr):
    n = len(arr)
    for p in range(n - 1):
        swapped = False
        for j in range(n - 1 - p):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break            # a clean pass means it is sorted: O(n)
    return arr               # worst case O(n^2), stable, in place` },
  ],

  selection: [
    { label: 'Pseudocode', title: 'selection.pseudo', lang: 'pseudo', src:
`selectionSort(A, n):
  for i = 0 to n-2
    min = i
    for j = i+1 to n-1
      if A[j] < A[min] then min = j
    if min <> i then swap A[i], A[min]
  // always n(n-1)/2 comparisons: O(n^2) whatever the input
  // exactly n-1 swaps at most, not stable` },
    { label: 'Python', title: 'selection.py', lang: 'py', src:
`def selection_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        smallest = i
        for j in range(i + 1, n):
            if arr[j] < arr[smallest]:
                smallest = j
        if smallest != i:
            arr[i], arr[smallest] = arr[smallest], arr[i]
    return arr        # n(n-1)/2 comparisons even if already sorted` },
  ],

  insertion: [
    { label: 'Pseudocode', title: 'insertion.pseudo', lang: 'pseudo', src:
`insertionSort(A, n):
  for i = 1 to n-1
    key = A[i]
    j = i - 1
    while j >= 0 and A[j] > key
      A[j+1] = A[j]           // shift right
      j = j - 1
    A[j+1] = key              // drop it in the gap
  // best case already sorted: O(n), worst case O(n^2), stable` },
    { label: 'Python', title: 'insertion.py', lang: 'py', src:
`def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]      # slide the bigger value right
            j -= 1
        arr[j + 1] = key             # drop key into the gap
    return arr       # O(n) on sorted input, O(n^2) on reversed` },
  ],
});

TOPICS.forEach(t => { if (t.code && CODE_MORE[t.id]) t.code.more = CODE_MORE[t.id]; });

Object.assign(CODE_MORE, {
  merge: [
    { label: 'Pseudocode', title: 'merge.pseudo', lang: 'pseudo', src:
`mergeSort(A, lo, hi):
  if lo >= hi then return            // one element is sorted
  mid = lo + (hi - lo) / 2
  mergeSort(A, lo, mid)
  mergeSort(A, mid+1, hi)
  merge(A, lo, mid, hi)

merge(A, lo, mid, hi):
  left  = copy of A[lo..mid]
  right = copy of A[mid+1..hi]
  i = j = 0; k = lo
  while i < left.size and j < right.size
    if left[i] <= right[j] then A[k++] = left[i++]
    else A[k++] = right[j++]
  copy whatever is left in either run
// O(n log n) time, O(n) extra space, stable` },
    { label: 'Python', title: 'merge.py', lang: 'py', src:
`def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])

    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    out.extend(left[i:])
    out.extend(right[j:])
    return out        # O(n log n), stable, needs O(n) extra space` },
  ],

  quick: [
    { label: 'Pseudocode', title: 'quick.pseudo', lang: 'pseudo', src:
`quickSort(A, lo, hi):
  if lo >= hi then return
  pivot = A[hi]                  // last element as pivot
  i = lo - 1
  for j = lo to hi-1
    if A[j] <= pivot then
      i = i + 1
      swap A[i], A[j]
  swap A[i+1], A[hi]             // pivot lands where it belongs
  quickSort(A, lo, i)
  quickSort(A, i+2, hi)
// average O(n log n), worst O(n^2) when the pivot is always extreme` },
    { label: 'Python', title: 'quick.py', lang: 'py', src:
`def quick_sort(arr, lo=0, hi=None):
    if hi is None:
        hi = len(arr) - 1
    if lo >= hi:
        return arr
    pivot = arr[hi]
    i = lo - 1
    for j in range(lo, hi):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[hi] = arr[hi], arr[i + 1]   # pivot home
    quick_sort(arr, lo, i)
    quick_sort(arr, i + 2, hi)
    return arr      # average O(n log n), in place` },
  ],

  'linked-list': [
    { label: 'Pseudocode', title: 'list.pseudo', lang: 'pseudo', src:
`Node = record
  value
  next

traverse(head):
  cur = head
  while cur <> null
    visit cur.value
    cur = cur.next                 // O(n)

insertAtHead(head, value):
  n = new Node(value)
  n.next = head
  head = n                         // O(1), two writes

deleteAfter(prev):
  target = prev.next
  prev.next = target.next
  free target                      // O(1) with the predecessor in hand` },
    { label: 'Python', title: 'list.py', lang: 'py', src:
`class Node:
    def __init__(self, value, nxt=None):
        self.value = value
        self.next = nxt

def traverse(head):
    cur = head
    while cur:                 # cur is None at the end
        print(cur.value)
        cur = cur.next         # O(n)

def insert_at_head(head, value):
    return Node(value, head)   # two writes, O(1)

def delete_after(prev):
    if prev.next:
        prev.next = prev.next.next   # the old node is freed` },
  ],

  'doubly-circular': [
    { label: 'Pseudocode', title: 'doubly.pseudo', lang: 'pseudo', src:
`Node = record
  value
  next
  prev

insertAfter(p, value):
  n = new Node(value)
  n.next = p.next
  n.prev = p
  p.next.prev = n
  p.next = n                 // four writes, O(1)

delete(n):
  n.prev.next = n.next
  n.next.prev = n.prev       // O(1), no walk to find the predecessor` },
    { label: 'Python', title: 'doubly.py', lang: 'py', src:
`class Node:
    def __init__(self, value):
        self.value = value
        self.next = self.prev = None

def insert_after(p, value):
    n = Node(value)
    n.next, n.prev = p.next, p
    p.next.prev = n
    p.next = n              # four pointer writes, O(1)

def delete(n):
    n.prev.next = n.next
    n.next.prev = n.prev    # the node never has to be searched for` },
  ],

  stack: [
    { label: 'Pseudocode', title: 'stack.pseudo', lang: 'pseudo', src:
`push(s, value):
  s.top = s.top + 1
  s.data[s.top] = value      // O(1)

pop(s):
  if isEmpty(s) then error
  value = s.data[s.top]
  s.top = s.top - 1
  return value               // O(1)

peek(s):    return s.data[s.top]
isEmpty(s): return s.top = -1
// LIFO: the last one in is the first one out` },
    { label: 'Python', title: 'stack.py', lang: 'py', src:
`class Stack:
    def __init__(self):
        self.data = []

    def push(self, value):
        self.data.append(value)      # O(1)

    def pop(self):
        if not self.data:
            raise IndexError('empty stack')
        return self.data.pop()       # O(1), removes the top

    def peek(self):
        return self.data[-1] if self.data else None` },
  ],

  queue: [
    { label: 'Pseudocode', title: 'queue.pseudo', lang: 'pseudo', src:
`enqueue(q, value):
  q.data[q.tail] = value
  q.tail = (q.tail + 1) % capacity      // O(1)

dequeue(q):
  if q.head = q.tail then error         // empty
  value = q.data[q.head]
  q.head = (q.head + 1) % capacity
  return value                          // O(1)

// FIFO: head chases tail around the ring, no shifting` },
    { label: 'Python', title: 'queue.py', lang: 'py', src:
`class Queue:
    def __init__(self, capacity=8):
        self.data = [None] * capacity
        self.cap = capacity
        self.head = self.tail = 0

    def enqueue(self, value):
        self.data[self.tail] = value
        self.tail = (self.tail + 1) % self.cap      # wrap around

    def dequeue(self):
        value = self.data[self.head]
        self.data[self.head] = None
        self.head = (self.head + 1) % self.cap      # O(1), no shifting
        return value` },
  ],

  'hash-table': [
    { label: 'Pseudocode', title: 'hash.pseudo', lang: 'pseudo', src:
`hash(key) = key mod m              // m buckets

insert(key, value):
  i = hash(k)
  append (key, value) to bucket[i] // O(1) average

search(k):
  i = hash(k)
  for each (key, value) in bucket[i]
    if key = k then return value   // O(1) average
  return not found                 // O(n) worst, everything in one bucket

delete(k): find it in bucket[i] and remove the entry` },
    { label: 'Python', title: 'hash.py', lang: 'py', src:
`BUCKETS = 7
table = [[] for _ in range(BUCKETS)]

def insert(key, value):
    i = key % BUCKETS
    for pair in table[i]:          # replace an existing key
        if pair[0] == key:
            pair[1] = value
            return
    table[i].append([key, value])  # O(1) average

def search(key):
    for k, value in table[key % BUCKETS]:
        if k == key:
            return value           # average O(1), O(n) if all collide
    return None` },
  ],

  trees: [
    { label: 'Pseudocode', title: 'bst.pseudo', lang: 'pseudo', src:
`insert(root, value):
  if root = null then return new Node(value)
  if value < root.value then root.left = insert(root.left, value)
  else if value > root.value then root.right = insert(root.right, value)
  return root

search(root, value):
  while root <> null
    if value = root.value then return true
    if value < root.value then root = root.left
    else root = root.right
  return false
// one comparison per level: O(h), O(log n) when balanced, O(n) when a chain` },
    { label: 'Python', title: 'bst.py', lang: 'py', src:
`class Node:
    def __init__(self, value):
        self.value = value
        self.left = self.right = None

def insert(root, value):
    if root is None:
        return Node(value)
    if value < root.value:
        root.left = insert(root.left, value)
    elif value > root.value:
        root.right = insert(root.right, value)
    return root

def search(root, value):
    while root:
        if value == root.value:
            return True
        root = root.left if value < root.value else root.right
    return False        # cost is the height of the tree` },
  ],

  graphs: [
    { label: 'Pseudocode', title: 'graph.pseudo', lang: 'pseudo', src:
`BFS(start):
  queue = [start]
  seen  = { start }
  while queue not empty
    v = queue.dequeue()
    visit v
    for each w in adj[v]
      if w not in seen then
        seen.add(w)
        queue.enqueue(w)
// visits every vertex and edge once: O(V + E)

DFS(v):
  visit v
  mark v as seen
  for each w in adj[v]
    if w not marked then DFS(w)` },
    { label: 'Python', title: 'graph.py', lang: 'py', src:
`from collections import deque

adj = {0: [1, 2], 1: [0, 3], 2: [0, 3], 3: [1, 2]}

def bfs(start):
    seen, order = {start}, []
    q = deque([start])
    while q:
        v = q.popleft()
        order.append(v)
        for w in adj[v]:
            if w not in seen:
                seen.add(w)
                q.append(w)
    return order        # O(V + E)

def dfs(v, seen=None):
    seen = seen or set()
    seen.add(v)
    for w in adj[v]:
        if w not in seen:
            dfs(w, seen)
    return seen` },
  ],
});

TOPICS.forEach(t => { if (t.code && CODE_MORE[t.id]) t.code.more = CODE_MORE[t.id]; });
