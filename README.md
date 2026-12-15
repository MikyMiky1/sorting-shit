# sorting shit

An interactive study companion for **Data Structures** (Innovation University, Faculty of Computers and Information Technology).

Every structure in the course, in course order, each one animated step by step, with the C++ you are expected to write and the complexity you are expected to state.

## What is inside

| Section | Topics |
| --- | --- |
| Foundations | What a data structure is, arrays and memory, pointers and memory, Big-O |
| Searching | Linear search, binary search (iterative and recursive) |
| Sorting | Bubble, selection, insertion, merge, quick |
| Linked lists | Singly linked list, doubly and circular lists |
| Stacks, queues, hashing | Stack, queue (circular buffer), hash table with chaining |
| Trees and graphs | Binary search tree and traversals, adjacency list, BFS and DFS |
| Reference | Complexity cheat sheet, practice questions |

Each topic has: a plain-language explanation, a step-through visualiser with play, pause, step and speed, a C++ implementation, a complexity table, and where it applies a callout with the mistake to avoid.

## Run it

No build step, no dependencies, no tracking.

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

Or just open `index.html` in a browser.

## Structure

```
index.html    shell, header, footer
styles.css    design tokens and every component
data.js       the content model: topics, code, tables, quiz
viz.js        step generators and renderers for every structure
app.js        router, navigation, rendering, controls
```

Adding a topic means adding one object to `TOPICS` in `data.js` and, if it needs an animation, one generator in `viz.js`.

## Accessibility

Keyboard reachable, visible focus rings, `prefers-reduced-motion` respected, dark and light themes, and the layout is usable from 320px up.

## Credit

Built from the course lecture and lab material. The algorithms are the standard textbook versions, written the way the course presents them.
