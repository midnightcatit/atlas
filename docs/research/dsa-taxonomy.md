# Algorithms and data structures taxonomy

This is the definitive list of sub-topics the algorithms and data structures material is built
from. Every page reads its shape from here, so the list aims to be complete rather than tidy. If a
standard course teaches a sub-topic and a working engineer meets it, it is in.

The document has four parts:

1. The interactive vocabulary: the small set of builders and steppers every page draws from, so a
   later reader knows what "the interactive it needs" means without re-deriving it.
2. The sub-topics, in seven families: linear structures, hash tables, trees, graphs, sorting,
   searching, and the analysis ground. Each sub-topic carries a one-line identity, its section
   outline (the exhaustive points its page must cover), the interactive it needs, and the verdict
   rules a build-mode interactive would check.
3. The final counts.
4. The mapping onto module 38 in `packages/curriculum/src/tracks.ts`, and where the material has
   to split into more than one module.

It ends with the references.

## How this was assembled

Sources, in the order they were read:

- **CLRS**: Cormen, Leiserson, Rivest and Stein, *Introduction to Algorithms*. Read for its
  structure (parts I to VI) and its treatment of red-black trees, B-trees, heaps, amortized
  analysis, and the graph algorithms. The book's part headings give the canonical grouping and its
  chapter list gives the long tail (Johnson's algorithm, augmenting data structures).
- **Sedgewick/Wayne**: *Algorithms*, 4th edition, and its booksite at `algs4.cs.princeton.edu`.
  Read for the chapter and section structure, which is the cleanest modern outline: fundamentals
  (stacks, queues, union-find), sorting (elementary, mergesort, quicksort, priority queues),
  searching (symbol tables, BSTs, balanced trees, hash tables), graphs (undirected, directed, MST,
  shortest paths), and strings (radix sorts, tries). It is the spine this list is checked against.
- **MIT 6.006**, *Introduction to Algorithms* (OpenCourseWare, Spring 2020). The lecture calendar
  gives the working order a real course uses: data structures, sorting, hashing, linear sorting,
  binary trees and AVL, binary heaps, BFS, DFS, weighted shortest paths, Bellman-Ford, Dijkstra,
  Johnson, dynamic programming, and complexity. Read for what a course actually schedules.
- **Berkeley CS 61B**, *Data Structures* (Josh Hug). A second course outline, heavier on
  implementations and on the structures a developer builds by hand. Read for the emphasis on
  lists, trees, hashing, heaps, tries, and graphs as things a reader writes.
- **Skiena**: *The Algorithm Design Manual*. Read for the catalog framing and the "when to reach
  for this" notes.
- **cp-algorithms** and the competitive-programming references, for the structures that live
  outside a first course but are standard in practice: the segment tree, lazy propagation, and the
  finer union-find variants.
- **Primary papers**, cited only as reference: Dijkstra (1959), Prim (1957), Kruskal (1956),
  Bellman (1958), Floyd (1962), Johnson (1977), Tarjan on strong components (1972) and on the
  union-find bound (1975), Fredman and Tarjan on Fibonacci heaps (1987), Pagh and Rodler on cuckoo
  hashing (2004), Gonnet and Munro on ordered hash tables (1979), Peters on timsort (2002), and
  Musser on introsort (1997).

Every complexity and every structure claim below is checked against at least two of CLRS,
Sedgewick/Wayne, and the course calendars. The count of algorithms and structures is set by what
those sources together teach, not by invention.

---

## The interactive vocabulary

Every page names one interactive, drawn from a small set. The set is the one the site already
builds from (`apps/site/src/lib/components/interactive/`): a **builder** (the build-your-own
canvas and its check, the shape of `buildModel.ts` and `buildChecks.ts`), a **stepper** (the
TimelineStepper: play, pause, step), a **sandbox** (a perturbable simulation with counters), a
**chart or slider** (a parameter driving a curve), and a **graph trace** (TraceMap on the graph
engine). A page with none still carries at least one static figure, and the verdict column then
says why a builder would not teach it.

**Builders (build mode, verdict-checked).** The reader places or manipulates the structure itself
and a check, a pure function over the arrangement, returns a pass and a plain message. Named
instances are reused across pages so a structure is built once and shown in several roles:

- `array-builder`: slots, index, capacity, a resize event.
- `list-builder`: nodes and pointers; singly, doubly, and circular modes.
- `stack-builder`, `queue-builder`, `deque-builder`: push, pop, enqueue, dequeue, with a live view
  of both ends and an overflow and underflow state.
- `hash-builder`: a hash function and a collision policy chosen by the reader, keys inserted and
  removed, with a live load factor and a resize.
- `bst-builder`, `avl-builder`, `rb-builder`: an insert and delete sequence, the tree redrawn, and
  the balance invariant shown or broken.
- `heap-builder`: insert and extract, the array and the tree shown together.
- `btree-builder`: insert into an order-m node, split on overflow.
- `trie-builder`: insert words and run prefix queries.
- `segment-builder`: build from an array, run a range query and a point update.
- `unionfind-builder`: a union and find sequence, the forest and the component labels shown.
- `graph-builder`: place vertices and edges, then run a chosen algorithm.
- `pathfinder`: a graph trace where the reader steps BFS, Dijkstra, or Bellman-Ford and watches
  the distance labels settle.

**Steppers (play and step).** A sequence of states the reader advances: the sort steppers, the
search steppers, the traversal steppers, and the rotation steppers inside the tree builders.

**Sandboxes.** A counter-driven simulation for the questions that are about cost over time: the
hash-load sandbox, the amortized-append sandbox, the collision-attack sandbox.

**Charts and sliders.** For the comparisons that are curves rather than states: the structure cost
chart, the growth curve, and the sort comparison chart, all on the existing chart primitive.

The verdict rules below are written the way `buildChecks.ts` writes them: the invariants a pure
function tests over the reader's arrangement, and the plain message it returns when one fails.

---

## 1. Linear structures

The arrangements a program reaches for first. Each is defined by which ends it lets you touch
cheaply, which is the whole of its cost profile.

### 1.1 Array

**What it is, and why it matters.** A run of same-typed values in consecutive memory, addressed by
index, so position-based access is one multiply and add and nothing else.

**Outline.** Contiguous storage and address arithmetic; constant-time read and write by index;
linear-time insert and delete in the middle because the tail shifts; fixed vs growable capacity;
the scan is the layout the cache and the prefetcher are built for; the memory cost of unused
capacity; the array as the substrate under nearly every other structure; multi-dimensional arrays
and row-major order; the honest note that the cache makes an array beat a cleverer structure for
many real workloads.

**Interactive.** `array-builder`, in index mode: the reader reads and writes by index and watches
the shift cost on a middle insert, with the operation count shown beside a live element count.

**Verdict rules.** Index reads return the stored value; an insert at index `i` shifts every element
from `i` to the end right by one and leaves the prefix unchanged; a delete at `i` shifts left and
the length drops by one; every read and write reports one step, and a middle insert reports steps
proportional to the tail. The check recomputes the expected array after each edit and names the
first index that differs.

### 1.2 Dynamic array

**What it is, and why it matters.** An array that grows itself, so the caller appends without
knowing the size up front, at the cost of an occasional reallocation that the average hides.

**Outline.** The growth policy (doubling or a factor near 1.5) and why the factor is chosen for
time against wasted space; amortized constant-time append and the derivation that the copy total
is bounded by the final size; the worst-case single append that copies everything; the shrink
policy on delete and the thrashing it avoids; reserve and upfront sizing to remove the stall from a
latency path; the comparison of the two growth factors in real allocators; the same policy in a
hash table resize.

**Interactive.** `array-builder` in growth mode, with a capacity bar, an append stream, and a
counter that shows copies against appends. A companion amortized-append stepper isolates the one
expensive append and the many cheap ones.

**Verdict rules.** After any sequence of appends the stored order is the insertion order; capacity
is at least the length; capacity grows only when a full array is appended to; the reported copy
count over the run is within a constant factor of the final length. The check names the first
append whose copy count breaks the amortized bound.

### 1.3 Singly linked list

**What it is, and why it matters.** Values in nodes that each hold a pointer to the next, so
insertion and removal are pointer changes rather than shifts, at the price of no random access.

**Outline.** The node as value plus next pointer; constant-time insert at the head; linear-time
search and no index jump; the predecessor problem for deletion (you must hold or find the node
before the one you remove); the head and optional tail pointers; the null terminator; reversal and
merge and cycle detection (Floyd's tortoise and hare); node overhead and the cache-miss chain of a
walk; the honest case where an array beats the list for the insert the list is said to win.

**Interactive.** `list-builder` in singly mode: the reader links nodes, inserts at the head and the
tail, removes a node, and reverses the list, with the walk length shown for each operation.

**Verdict rules.** Following the next pointers from the head visits each node exactly once and ends
at null; a head insert adds one node and touches no other; a middle insert can only be reached
after walking to the predecessor; a reversal flips every next pointer and moves the head to the old
tail. The check walks the reader's list and reports the first broken link or a cycle.

### 1.4 Doubly linked list

**What it is, and why it matters.** Nodes with pointers both ways, so a node can be removed in
constant time when you hold a pointer to it, which is what a cache eviction order needs.

**Outline.** The prev and next pointers and the sentinel or head-and-tail conventions; constant-time
insert and delete given the node; constant-time prepend and append with a tail pointer; the doubled
pointer overhead; the invariant that `node.next.prev` is `node`; the doubly linked list plus hash
map as the shape of an LRU cache; the intrusive-list pattern in kernels; iteration with safe
removal.

**Interactive.** `list-builder` in doubly mode: the reader removes a node they already hold and
watches it cost one step, versus the walk a singly list would need; the reverse links are drawn so
a broken invariant is visible.

**Verdict rules.** For every node, `next.prev` points back to it and `prev.next` points forward;
removing a held node relinks its two neighbours and never walks the list; the list's forward walk
and backward walk visit the same values in opposite order. The check reports the first node whose
back link disagrees.

### 1.5 Circular list

**What it is, and why it matters.** A list whose last node points back to the first, so the
structure has no end and a turn-taking walk can go round forever, which is what round-robin
scheduling and a streaming buffer want.

**Outline.** The last-to-first link; singly and doubly circular forms; the choice of head becomes
arbitrary, so an operation names a current node instead; traversal termination by counting or by
revisiting the start; the ring buffer as the array form; the Josephus problem as the classic
question; round-robin and token-passing uses.

**Interactive.** `list-builder` in circular mode: the reader advances a cursor round the ring and
marks where traversal stops, with a warning when a walk never terminates.

**Verdict rules.** The ring closes exactly once (following next from any node returns to it after
exactly the node count); an insert or delete keeps the ring closed; a traversal that stops only on
revisiting the start is flagged as non-terminating unless a cursor rule is set. The check reports
whether the walk closed and in how many steps.

### 1.6 Stack

**What it is, and why it matters.** A last-in, first-out collection where both ends of the action
are the same end, so it is the natural fit for anything nested or backtracking.

**Outline.** Push and pop at the top; the pushdown rule and why the last in is the first out;
constant-time push and pop; array-backed and list-backed implementations and their trade; the call
stack and recursion; matching brackets and expression evaluation (shunting yard, postfix); depth-first
search and backtracking; undo and the browser back button; overflow and underflow; the stack as the
machine's own structure from an earlier module.

**Interactive.** `stack-builder`: the reader pushes and pops and watches the top move, with a
verdict on order. A companion stepper shows bracket matching or a postfix evaluation driven by the
stack.

**Verdict rules.** Pop returns the most recently pushed item not yet popped; pop on an empty stack
is refused; the sequence pushed and the sequence popped are reverses of each other; a bracket-match
stepper passes only when the stack is empty at the end and never pops a mismatched type. The check
replays the reader's operations and reports the first order violation.

### 1.7 Queue

**What it is, and why it matters.** A first-in, first-out collection where one end takes in and the
other hands out, so arrival order is preserved, which is what fairness and level-by-level search
need.

**Outline.** Enqueue at the back and dequeue at the front; the first-in-first-out rule; constant
time on both ends; the circular array buffer and the wrap arithmetic; the naive shift-per-dequeue
that makes it quadratic; the queue in breadth-first search, task scheduling, buffering, and
rate-limited pipelines; the bounded queue and backpressure; the priority queue as the ordered
cousin, covered later.

**Interactive.** `queue-builder`: the reader enqueues and dequeues and sees both ends, with the
circular buffer drawn and the wrap cost shown. A stepper shows breadth-first order over a small
graph.

**Verdict rules.** Dequeue returns the oldest item not yet dequeued; dequeue on an empty queue is
refused; enqueue on a full bounded queue is refused rather than overwriting; the circular buffer
advances the front and back indices modulo the capacity and never shifts. The check replays the
operations and reports the first order or capacity violation.

### 1.8 Deque

**What it is, and why it matters.** A double-ended queue that lets both ends push and pop in
constant time, which is what a sliding window and a work-stealing scheduler need.

**Outline.** Constant-time operations at both ends; the circular array and the growth policy that
keeps it amortized; the doubly linked form; the deque as both a stack and a queue by fixing which
end you use; the monotonic deque for sliding-window maximum; work stealing and the deque per
worker; the deque in Python and `std::deque` and their block-based backing; the index arithmetic
that makes a ring deque work.

**Interactive.** `deque-builder`: the reader pushes and pops at both ends and runs a sliding-window
maximum over a stream, with the window contents shown.

**Verdict rules.** Push or pop at either end costs one step and leaves the other end untouched; the
deque behaves as a stack when one end is fixed and as a queue when opposite ends are used; a
sliding-window maximum stepper reports the true maximum at each step, checked against a brute-force
scan. The check replays the operations and reports the first end or window disagreement.

---

## 2. Hash tables

The structure that turns a key into an address. The family splits into the function that scatters
keys, the policy that handles two keys landing together, and the maintenance that keeps the table
from filling.

### 2.1 Hash functions

**What it is, and why it matters.** A function that maps a key to a slot index, deterministically
and spread evenly, so a lookup can jump instead of search.

**Outline.** The properties a good hash has: deterministic, uniform over slots, fast, and hard to
invert; the integer hash (division and multiplicative methods, and the poor behaviour of
low-entropy keys); hashing strings (polynomial rolling hash, FNV, and the modern keyed hashes
SipHash and MurmurHash); the equals-and-hashCode contract, because equal keys must hash equal;
universal hashing and the choice of a random function per run to defeat an adversary; the
distinction between a content hash for storage and a hash for a table; why a cryptographic hash is
not needed here and is often too slow.

**Interactive.** `hash-builder` in function mode: the reader picks a hash function and keys, and a
distribution histogram shows their spread over the slots, redrawn as keys are added. A companion
collision-attack sandbox lets the reader pick keys an adversary would choose against a weak
function.

**Verdict rules.** The same key always hashes to the same slot; equal keys hash equal; the spread
over slots stays within a bound for the sample keys under a good function and visibly collapses
under a weak one. The check reports the fill of the fullest slot and names the function that
produced it.

### 2.2 Collision by chaining

**What it is, and why it matters.** When two keys land in the same slot, the slot holds a short
list, so a collision costs a walk of that list rather than a lost key.

**Outline.** The bucket array with a list per bucket; the expected cost as one plus the load
factor; the worst case when every key hashes alike; the node-per-entry overhead and the cache cost
of chasing the chain; the balanced-tree bucket that caps the worst case at logarithmic (the Java
`HashMap` policy of converting a long bucket to a red-black tree); insertion at the head versus the
tail; deletion from a chain.

**Interactive.** `hash-builder` in chaining mode: the reader inserts and removes keys, the buckets
grow chains, and a probe counter shows the walk for each lookup.

**Verdict rules.** Every inserted key is found by hashing it and walking its bucket; no key is
lost on insert or delete; the lookup cost equals the length of the chain reached plus one; a key
absent from the table reports not found after walking the full chain. The check recomputes each
bucket and reports the first key missing or extra.

### 2.3 Open addressing and probing

**What it is, and why it matters.** Instead of chains, collisions are resolved by probing the array
for the next free slot, which keeps everything in one array and is friendlier to the cache.

**Outline.** The probe sequence and the requirement that the table never fills; linear probing and
primary clustering; quadratic probing and secondary clustering; double hashing and the choice of a
step coprime with the size; the deletion problem and tombstones; robin-hood hashing and its short
worst-case probes; cuckoo hashing and its two choices per key; the trade of open addressing
(fast, no node overhead, must stay below full) against chaining (simple, tolerant, more memory).

**Interactive.** `hash-builder` in open-addressing mode: the reader picks a probe policy, inserts,
searches, and deletes, and the probe sequences are drawn with the cluster they form. A sandbox
shows the expected probe count rising as the load factor climbs.

**Verdict rules.** Search follows the same probe sequence as insert and finds the key; delete
leaves a tombstone rather than an empty slot so later probes do not stop early; the table never
reaches full (insert is refused near capacity); double hashing uses a step coprime with the size so
its sequence visits every slot. The check replays the operations and reports the first probe
sequence that skips a live key.

### 2.4 Load factor

**What it is, and why it matters.** The ratio of stored keys to slots, the single number that
predicts how many probes a lookup makes and when the table must grow.

**Outline.** The definition and its range; the expected probes as a function of the load factor for
chaining and for open addressing (and how the open-addressing cost rises sharply near one); the
threshold that triggers a resize; the trade of a low load factor (fast, wasteful) against a high one
(slow, compact); why an adversary can force the worst load distribution; the effect of the hash
quality on the practical threshold.

**Interactive.** `hash-builder` with the load-factor dial: the reader adds keys and watches the
load factor and the average probe count climb on a chart, then triggers a resize and sees both
drop.

**Verdict rules.** The reported load factor equals the key count divided by the slot count; the
average probes stay within the expected curve for the current factor; a resize fires at the
threshold, not before or after. The check reports the first operation where the measured probes
diverge from the bound.

### 2.5 Resizing and rehashing

**What it is, and why it matters.** When the table fills, it is rebuilt larger and every key is
reinserted, which costs one expensive operation that the average hides.

**Outline.** The trigger at the load-factor threshold; the new size (usually doubling) and the cost
of rehashing every key; the amortized constant-time insert that results; the shrink on heavy
deletion and the hysteresis that avoids thrashing; the stall a rehash causes on a latency path and
the incremental or gradual rehash that spreads it; reserved capacity to remove the stall; the same
mechanism as the dynamic array's growth.

**Interactive.** `hash-builder` with a resize event: the reader crosses the threshold and watches
the table double and the keys redistribute, with the rehash cost counted against the number of
inserts. An amortized-rehash stepper isolates the spike.

**Verdict rules.** A resize only when the load factor crosses the threshold; after the resize every
key is still present and findable; the rehash total over the run is bounded by a constant factor of
the final key count; the shrink uses a lower threshold than the growth threshold so it cannot
thrash. The check names the first key lost or the first resize that breaks the amortized bound.

### 2.6 Ordered hashing

**What it is, and why it matters.** A hash table that still answers range and order questions, or
that iterates in a meaningful order, which a plain unordered table cannot.

**Outline.** The plain table's lost order as the problem; preservation of insertion or access order
with an auxiliary doubly linked list (the `LinkedHashMap` shape) and its use for an LRU cache;
ordered hash tables that keep keys sorted within the table so iteration is sorted (Gonnet and
Munro) and their open-addressing placement rule; the cost added to insert when keys stay in order; the
alternatives when order matters (a balanced tree, or a sorted array, or an index beside the table);
the common real need, which is iteration order for reproducibility rather than true range queries.

**Interactive.** `hash-builder` in ordered mode: the reader inserts keys and watches both the
bucket array and a sorted iteration order, then removes a key and sees the order stay intact. The
contrast with the unordered table is shown side by side.

**Verdict rules.** Iteration returns keys in the promised order (insertion, access, or sorted);
insert and delete preserve that order; a lookup still costs hash time, not a scan; a range request
returns exactly the keys in the half-open interval. The check walks the iteration order and reports
the first key out of place.

---

## 3. Trees

The structures that keep data ordered and searchable in logarithmic time, and the ones built on
top of that order. The family runs from the plain binary tree through the balanced and multi-way
forms to the specialized trees a working engineer meets.

### 3.1 Binary tree

**What it is, and why it matters.** A tree where each node has at most two children, the base
shape under search trees, heaps, and expression trees.

**Outline.** Node, child, parent, subtree, leaf, root, depth, height, and level; full, complete,
perfect, and balanced as separate definitions; the height against the node count (the best case is
logarithmic, the worst is linear); the two representations (nodes and pointers, or a flat array
with the `2i` and `2i+1` indexing a heap uses); the recursive and iterative ways to walk it; the
expression tree and the parse tree as applications.

**Interactive.** `graph-builder` restricted to tree mode, or `bst-builder` with the ordering rule
turned off: the reader places nodes and the figure labels the height, the completeness, and
whether it is balanced.

**Verdict rules.** Every node has at most two children; the height reported equals the longest root
to leaf path; a tree declared complete has all levels full except the last, filled left to right;
the array representation's parent and child indices agree with the drawn edges. The check reports
the first node that breaks the claimed shape.

### 3.2 Binary search tree

**What it is, and why it matters.** A binary tree with the ordering rule that smaller keys go left
and larger go right, so a search halves the range at each node and the work is the tree's height.

**Outline.** The ordering invariant and why it holds for every subtree, not just each node; search,
insert, and the three delete cases (leaf, one child, the two-child case that swaps with the
in-order successor or predecessor); minimum, maximum, successor, and predecessor; the height as the
cost and the degenerate sorted-insert case that turns the tree into a linked list; the distinction
between a balanced and unbalanced tree; the same idea generalized to a treap or a random tree to
avoid the worst case without rebalancing.

**Interactive.** `bst-builder`: the reader inserts a sequence and deletes nodes, and the figure
shows the ordering invariant and the height. Inserting sorted keys in a second panel shows the
degenerate chain and the height climbing to the node count.

**Verdict rules.** For every node, all keys in the left subtree are smaller and all in the right are
larger; the reported height equals the true longest path; search follows the ordering rule and finds
an inserted key and misses an absent one; each delete case leaves the invariant intact. The check
walks the tree and reports the first node out of order.

### 3.3 Tree traversal

**What it is, and why it matters.** The orders in which a tree's nodes are visited, which decide
whether the walk is a sorted listing, a prefix expression, or a breadth-first sweep.

**Outline.** Preorder, in-order, and postorder as depth-first orders and their uses (copy, sorted
listing, postfix evaluation); level-order as breadth-first; the in-order walk of a BST yields
sorted keys; recursive and iterative forms and the explicit stack the iterative form needs; the
constant-space Morris traversal and the threaded tree; the Euler tour that visits each edge twice;
the recursion depth against tree height.

**Interactive.** A traversal stepper over a fixed small tree: the reader picks an order and steps
through the visits, with the node sequence building and its recurrence shown.

**Verdict rules.** The preorder emits a node before its children, the in-order between them, and
the postorder after them; the in-order of a BST is non-decreasing; the level-order visits by
increasing depth and left to right within a level; every node is visited exactly once. The check
replays the student's sequence and reports the first out-of-order visit.

### 3.4 AVL tree

**What it is, and why it matters.** A binary search tree that keeps the height difference of every
node within one, so the height stays logarithmic and lookups keep their guarantee.

**Outline.** The balance factor and the height invariant (minus one, zero, or one); the four
rotations (left-left, right-right, left-right, right-left) as local rewrites; the insert path
ending in at most one rotation (single or double); the delete path that may need a rotation at
every level on the way up; the guarantee of logarithmic height; the tighter balance and its cost in
more rotations on update, against a red-black tree which balances less strictly and rotates less;
where AVL is chosen (read-heavy in-memory maps).

**Interactive.** `avl-builder`: the reader inserts and deletes and the figure shows the balance
factor at each node, the rotation performed, and the height. A rotation stepper lets the reader run
one rotation at a time.

**Verdict rules.** Every node's balance factor is in the set minus one, zero, one; the reported
height is logarithmic in the node count; each rotation preserves the in-order key sequence; the
tree after each operation is a valid search tree. The check recomputes the balance factors and
reports the first node that violates the bound.

### 3.5 Red-black tree

**What it is, and why it matters.** A binary search tree with a colour per node and a small set of
rules that keep it balanced with fewer rotations than AVL, which is why it is the tree in most
standard libraries.

**Outline.** The colour rules (the root is black, no red node has a red child, every root-to-leaf
path has the same black count); the resulting height bound of twice the logarithm; insert and the
recolouring and rotation cases; delete and its harder fix-up; the comparison with AVL (red-black
rotates less on insert and delete and is slightly less balanced, so lookups are a shade slower); the
left-leaning variant (Sedgewick) that simplifies the code; the use in `std::map` and Java's
`TreeMap`.

**Interactive.** `rb-builder`: the reader inserts a sequence and the figure shows the colours, the
recolourings, and the rotations, with the black-height shown along every root-to-leaf path after
each step.

**Verdict rules.** The root is black; no red node has a red child; every root-to-leaf path has the
same number of black nodes; the tree is a valid search tree; the reported height is at most twice
the logarithm of the count. The check recomputes the colours on every path and reports the first
violation.

### 3.6 B-tree

**What it is, and why it matters.** A balanced multi-way search tree that holds many keys per node,
so one disk or block read fetches hundreds of keys, which is why databases and file systems use it.

**Outline.** The order or minimum-degree parameter and the key-count bounds per node; every leaf at
the same depth; the search that chooses the child between two keys; insertion by splitting a full
node before descending (or after); deletion by borrowing from a sibling or merging; the high fan-out
that keeps the height tiny (three or four levels for millions of keys); the node as a disk block or
page; the design goal of minimizing disk reads rather than comparisons.

**Interactive.** `btree-builder`: the reader inserts into a node of order m, watches a full node
split and the median rise, and reads the resulting block count. A slider changes the order and the
height responds.

**Verdict rules.** Every node holds between the minimum and maximum keys (except the root); all
leaves are at the same depth; keys in a node are sorted; each child's key range sits between the
two bracketing keys; a split moves the median up and leaves two legal children. The check reports
the first node that breaks a bound or the depth rule.

### 3.7 B+-tree

**What it is, and why it matters.** A B-tree variant that stores all keys in the leaves and links
them in order, so range scans walk the leaves instead of climbing the tree, which is what a database
index wants.

**Outline.** Internal nodes hold only routing keys; every key lives in a leaf; the leaves are linked
for sequential range scans; the higher fan-out that follows from smaller internal nodes; the search
that always descends to a leaf; the range query as a descent plus a leaf walk; the reason database
indexes and key-value stores use it rather than a plain B-tree; the clustered index (data in the
leaves) against the secondary index (pointers in the leaves).

**Interactive.** `btree-builder` in B+-tree mode with the leaf chain drawn: the reader runs a point
lookup and a range scan and watches the descent and the leaf walk, with the number of leaves
touched shown.

**Verdict rules.** Every key appears in exactly one leaf; internal node keys only route and are
copies of leaf keys; the leaf chain is sorted and complete; a range scan visits only the leaves in
the interval plus their routing path. The check reports the first key missing from a leaf or the
first break in the leaf chain.

### 3.8 Heap and binary heap

**What it is, and why it matters.** A complete binary tree that keeps the extreme value at the root,
so the smallest or largest is served in logarithmic time without a full sort.

**Outline.** The heap property (a min-heap has each parent no larger than its children); the
complete-tree shape that lets it live in a flat array with `2i` and `2i+1` indexing; sift-up on
insert and sift-down on extract, each logarithmic; the linear-time bottom-up build (Floyd's
heapify) and why it beats repeated insertion; peek at the root in constant time; the heap as the
engine of heapsort and of the priority queue; the d-ary heap as a fan-out knob; the mergeable heaps
(binomial, Fibonacci, pairing) that add a cheap union at other costs.

**Interactive.** `heap-builder`: the reader inserts and extracts and watches the array and the tree
stay in step, with each sift path drawn. A build stepper shows bottom-up heapify finishing in
linear time.

**Verdict rules.** Every parent is no larger than its children (min-heap); the array is complete so
no index is skipped before the last; extract returns the root and the last element takes its place
before sifting down; the bottom-up build produces a valid heap in linear comparisons. The check
walks the array, recomputes the parent relation, and reports the first violation.

### 3.9 Priority queue

**What it is, and why it matters.** The abstract collection that always hands back the highest
priority item, the interface behind scheduling, shortest paths, and top-k, usually implemented with
a heap.

**Outline.** The interface (insert, peek, extract, and often decrease-key); the heap as the default
implementation; the operation costs and how decrease-key changes them (logarithmic for a binary
heap, constant-amortized for Fibonacci); the priority against insertion-order ties and stability;
the uses in Dijkstra and Prim, the k-way merge, event simulation, and top-k selection; the bounded
variant and the replacement policy; the alternative implementations (sorted list, balanced tree)
and when each is better.

**Interactive.** `pq-builder`, built on `heap-builder`: the reader inserts items with priorities,
peeks, extracts, and (where supported) lowers a key, and the highest priority is always at the top.
A stepper shows a k-way merge or a top-k scan driven by the queue.

**Verdict rules.** Extract always returns an item of highest priority (or an admitted tie rule);
peek does not remove; decrease-key lowers a key and restores the heap property; the queue never
returns an item twice. The check replays the operations and reports the first extraction out of
priority order.

### 3.10 Trie

**What it is, and why it matters.** A tree keyed by the characters of a string, so a lookup costs
the length of the key rather than the number of keys, which is what autocomplete and prefix search
need.

**Outline.** Characters on the edges and a node per prefix; the end-of-word marker; lookup and
insert in key-length time; the space cost and the wasted single-child chains; the compressed or
radix trie (Patricia) that merges those chains; the ternary search tree as a space-saving hybrid;
the suffix trie and the suffix tree for substring search; prefix enumeration and autocomplete;
the uses in spell check, IP routing (longest-prefix match), and string dictionaries.

**Interactive.** `trie-builder`: the reader inserts words and runs prefix queries, and the figure
highlights the path taken and the subtree returned, with the node count shown beside the word
count.

**Verdict rules.** Every inserted word has a root-to-marker path; a prefix query returns exactly the
words in the subtree under that prefix; a lookup of an absent word ends on a missing edge or a
missing marker; no two words share a marker. The check walks the reader's trie and reports the
first word missing or extra under a prefix.

### 3.11 Segment tree

**What it is, and why it matters.** A tree over an array that answers range queries and point
updates in logarithmic time, the structure behind range-sum, range-minimum, and the many problems
that reduce to them.

**Outline.** The recursive split of the array into halves and the aggregate stored per node; the
build in linear time; the range query that combines logarithmic many nodes; the point update and
the path it refreshes; lazy propagation for range updates, with the pending tag pushed down; the
range-minimum and range-sum instances; the comparison with the Fenwick tree (less general but
smaller and faster) and the sparse table (static queries in constant time, no updates); the uses in
computational geometry and competitive problems.

**Interactive.** `segment-builder`: the reader builds the tree from an array, runs a range query,
and performs a point or range update, and the figure lights the nodes the query combines. The
reported aggregate is shown beside a brute-force recompute.

**Verdict rules.** The aggregate at each node equals the combine of its children; a range query
returns the true aggregate of the interval; a point update refreshes exactly the path to the root; a
lazy range update pushes its tag before any partial descent. The check recomputes the interval by
brute force and reports the first query whose answer differs.

### 3.12 Disjoint set (union-find)

**What it is, and why it matters.** A structure that tracks which elements are in the same group
under merging, with near-constant-time union and find, which is what connectivity and Kruskal's
minimum spanning tree need.

**Outline.** Make-set, find, and union; the forest of parent pointers and the representative as the
root; union by rank or by size to keep the trees shallow; path compression to flatten as you go; the
near-constant amortized bound (the inverse Ackermann function); the application to connected
components, cycle detection, and Kruskal's algorithm; the extension with additional per-set data;
the note that the bound needs both optimizations, and that either alone is weaker.

**Interactive.** `unionfind-builder`: the reader runs union and find operations and watches the
forest form, with the component labels and the depths shown. A sandbox compares the operation count
with and without path compression.

**Verdict rules.** Two elements report the same representative exactly when they are in the same
set; union merges the two sets and to be efficient attaches the shallower tree under the deeper;
find returns the root and, with compression, points every visited node at it; no cycle forms among
the parent pointers. The check replays the operations and reports the first pair whose sameness
disagrees with a ground-truth grouping.

---

## 4. Graphs

The structure for relationships. The family is the representations, the two traversals everything
else builds on, and the classic problems a course always covers.

### 4.1 Representations

**What it is, and why it matters.** The way a graph is stored, which decides the memory it costs
and how fast each query runs, so it is the first choice a graph problem forces.

**Outline.** The adjacency list (each vertex's neighbours) with space proportional to vertices plus
edges; the adjacency matrix with space proportional to the square of the vertices and constant-time
edge tests; the edge list and the incidence forms; sparse against dense graphs and which
representation each favours; directed, undirected, weighted, and labelled edges; the adjacency
list of maps or lists and the layout cost; the same graph as a matrix for dense algebraic
operations against a list for traversal.

**Interactive.** `graph-builder`: the reader places vertices and edges and toggles the
representation, and the figure shows the memory footprint and the cost of an edge test and a
neighbour enumeration change.

**Verdict rules.** Both representations encode the same edge set; the matrix is symmetric for an
undirected graph and the list stores each edge for a directed one; an edge test is constant in the
matrix and linear in the degree in the list; enumerating neighbours visits every neighbour once.
The check compares the reader's two encodings and reports the first edge that differs.

### 4.2 Breadth-first search

**What it is, and why it matters.** A traversal that explores everything one edge away, then two,
using a queue, so it finds the shortest path in an unweighted graph and reveals the layers.

**Outline.** The queue-driven frontier and the visited set; the level order and the distance in
edges; the shortest path in an unweighted graph and the predecessor tree that reconstructs it; the
linear cost in vertices plus edges; its use for bipartite checking, connected components, and
grid flood fill; the memory of a wide frontier; the distinction from its weighted cousin, Dijkstra.

**Interactive.** `pathfinder` in BFS mode: the reader starts from a source and steps the frontier,
watching the distance labels settle and the levels colour in. The shortest path is drawn once the
target is reached.

**Verdict rules.** Every vertex at distance d is discovered only after every vertex at distance
d minus one; the recorded distance equals the true fewest-edge distance; no vertex is enqueued
twice; the predecessor tree, walked back from the target, is the shortest path. The check recomputes
BFS in a reference implementation and reports the first vertex whose distance differs.

### 4.3 Depth-first search

**What it is, and why it matters.** A traversal that follows one path as far as it can, then backs
up, using a stack or recursion, and the tool for cycle detection, ordering, and reachability.

**Outline.** The recursion or explicit stack and the visited set; the preorder and postorder
timestamps and the tree, back, forward, and cross edges; the linear cost in vertices plus edges;
cycle detection in a directed graph by a back edge; topological ordering from the finish order;
strongly connected components (Kosaraju and Tarjan); the recursion depth against the graph size and
the iterative rewrite that avoids a stack overflow.

**Interactive.** `pathfinder` in DFS mode: the reader steps the descent and the backtrack, watching
the recursion stack and the finish times. A companion exercise marks the edge types after the run.

**Verdict rules.** Every vertex is visited exactly once; the preorder and postorder times are
consistent with the tree; an edge to a vertex still on the stack is a back edge and signals a cycle
in a directed graph; the topological order from finish times is decreasing by finish time. The
check recomputes the times and reports the first inconsistency.

### 4.4 Topological sort

**What it is, and why it matters.** A linear order of a directed acyclic graph where every edge
points forward, which is the order a build system, a dependency resolver, or a course schedule
needs.

**Outline.** The acyclicity precondition and the contradiction when a cycle exists; Kahn's algorithm
(repeatedly take a vertex of in-degree zero, using a queue) and the DFS finish-order method; the
linear cost in vertices plus edges; the tie-breaking that gives many valid orders; the use in build
systems, package managers, task scheduling, and spreadsheet recalculation; the cycle report as the
residual vertices when Kahn stalls.

**Interactive.** `pathfinder` in topological mode: the reader runs Kahn's algorithm and watches
in-degrees drop and the order build, then adds an edge that makes a cycle and sees the stall.

**Verdict rules.** The output contains every vertex once; for every edge the source precedes the
target; a cycle is reported exactly when no linear order exists, and the reported residual vertices
form the cycle. The check walks every edge of the reader's graph and reports the first that points
backward.

### 4.5 Shortest paths

**What it is, and why it matters.** The least-cost route between vertices under edge weights, the
problem behind routing, navigation, and any weighted planning, with a different algorithm per graph
class.

**Outline.** Unweighted shortest path by BFS; the non-negative case and Dijkstra's greedy relaxation
with a priority queue (and the logarithmic-with-a-heap and Fibonacci-heap variants); the negative
edge case and Bellman-Ford with its vertex-count rounds and negative-cycle detection; the
acyclic case and the topological-order single pass; the all-pairs problem and Floyd-Warshall
(cubic) and Johnson's (which reweights to reuse Dijkstra); the heuristic A* search for a target;
the relaxation step itself, the core of all of them.

**Interactive.** `pathfinder` in shortest-path mode with a weight slider: the reader steps Dijkstra
and watches the tentative distances settle and the priority queue drain, then switches to
Bellman-Ford and sees the extra rounds, then adds a negative cycle and sees it flagged. A
side-by-side shows why Dijkstra fails on a negative edge.

**Verdict rules.** The final distance to every reachable vertex equals the true minimum; an
unreachable vertex keeps an infinite distance; the predecessor tree has no cycle; a negative cycle
taints only the vertices reachable through it and is reported rather than returning a finite
answer; Dijkstra is refused on an input with a negative edge. The check compares against a reference
implementation and reports the first vertex whose distance differs.

### 4.6 Minimum spanning tree

**What it is, and why it matters.** The cheapest set of edges that connects every vertex, the
problem behind network design and clustering, and the cleanest illustration of the greedy method.

**Outline.** The spanning-tree definition and the minimum weight; the cut property that makes the
greedy choice safe; Kruskal's algorithm (sort the edges, add the safe ones with union-find) and its
edge-sort cost; Prim's algorithm (grow one tree, always add the cheapest crossing edge with a
priority queue); the tie case of equal weights and the many valid trees; the dense against sparse
choice; the use in network and circuit design and in single-linkage clustering; the maximum spanning
tree as the same problem with negated weights.

**Interactive.** `pathfinder` in MST mode: the reader runs Kruskal and watches edges sort and the
union-find accept or reject each, then runs Prim and watches the tree grow by the cheapest crossing
edge. The total weight builds as edges are added.

**Verdict rules.** The result is a spanning tree (connected and acyclic); its total weight is
minimal; every accepted edge is the minimum crossing edge of some cut (for Kruskal, its endpoints
are in different components at the moment of acceptance); every rejected edge would have formed a
cycle. The check recomputes the minimum weight and reports the first accepted edge that is not safe.

### 4.7 Connectivity and components

**What it is, and why it matters.** Which vertices can reach which, the question that labels a graph
into groups and finds the parts whose removal would break the network.

**Outline.** Connected components in an undirected graph by BFS, DFS, or union-find; strongly
connected components in a directed graph by Kosaraju's two-pass method or Tarjan's single pass; the
condensation of a directed graph into its components; bridges and articulation points whose removal
disconnects the graph; biconnectivity and two-edge connectivity; the reduction of a problem to its
components; the linear cost in vertices plus edges for most of these.

**Interactive.** `pathfinder` in components mode: the reader runs the labelling and watches
components colour in, then removes an edge and sees a bridge break a component in two. A
directed-graph toggle shows strong components on the same vertices.

**Verdict rules.** Two vertices carry the same component label exactly when a path joins them
(respecting edge direction for the strong case); removing a bridge increases the component count;
an articulation point's removal disconnects its component; every vertex is labelled. The check
recomputes the grouping with a reference method and reports the first vertex mislabelled.

---

## 5. Sorting

The most studied problem in the field. The family is the ground the problem sits on, the ten
algorithms a course teaches, and the hybrids a real library ships.

### 5.1 The sorting ground

**What it is, and why it matters.** The facts that frame every sort: the comparison lower bound, the
meaning of stability, and the properties (in-place, adaptive, external) that pick a sort for a job.

**Outline.** The comparison model and the decision-tree lower bound of n log n (the n factorial
orders and the halving argument); the sorts that beat the bound by not comparing (counting, radix,
bucket); stability and which of the comparison sorts keep it; in-place against extra-memory sorts;
adaptive sorts that exploit existing order; internal against external sorts for data larger than
memory; the inversion count as the measure of how unsorted a sequence is.

**Interactive.** A chart and slider: the reader picks a distribution (random, sorted, reversed,
few distinct) and sees the comparison count of each sort, on the existing chart primitive against
a brute-force counter. No builder, because the lesson is a cost comparison over distributions rather
than a structure to assemble.

**Verdict rules.** Not a builder. The chart's lesson is checked by the counter: a sort's reported
comparisons must match a reference count, and a sort claimed stable must keep equal keys in input
order on a probe sequence. A claimed stability that fails on the probe is the finding.

### 5.2 Bubble sort

**What it is, and why it matters.** A sort that repeatedly swaps adjacent out-of-order pairs, the
teaching sort whose quadratic cost shows why better sorts exist.

**Outline.** The adjacent-swap pass and the largest element bubbling to the end each pass; the early
exit when a pass makes no swap; quadratic comparisons and swaps in the worst and average case and
linear on already-sorted input with the early exit; stability and in-place operation; why it is not
used in practice.

**Interactive.** A sort stepper over a small array: the reader steps a pass and watches elements
bubble. A comparison guard counts steps.

**Verdict rules.** The output is sorted; equal keys keep their input order; the early-exit variant
stops after a pass with no swap; the step count is within the quadratic bound and drops to linear on
sorted input. The check reports whether the array is sorted and whether stability held.

### 5.3 Insertion sort

**What it is, and why it matters.** A sort that grows a sorted prefix by inserting each next element
into place, the fast small-input sort that real libraries fall back to inside their hybrids.

**Outline.** The sorted-prefix invariant and the shift-until-fits insert; quadratic worst case and
linear best case on nearly-sorted input (the reason it beats quicksort on small or almost-sorted
runs); stability and in-place operation; the binary-search variant that cuts comparisons but not
shifts; the use as the base case of merge sort and quicksort and inside timsort.

**Interactive.** A sort stepper: the reader steps the insertion of each element and watches the
prefix stay sorted and the shifts happen.

**Verdict rules.** At every step the prefix is sorted; the final array is sorted; the shift count
matches the inversion count above each element; equal keys keep input order. The check recomputes
the inversion count and reports the first element misplaced.

### 5.4 Selection sort

**What it is, and why it matters.** A sort that repeatedly selects the smallest remaining element
and swaps it into place, notable for using the fewest swaps.

**Outline.** The select-the-minimum scan and the single swap per position; quadratic comparisons in
every case (its cost does not improve on sorted input); the linear number of swaps, which matters
when a swap is expensive; the loss of stability in the standard array form; the in-place property;
where the minimal-movement property is worth the extra comparisons.

**Interactive.** A sort stepper: the reader steps the scan for the minimum and the swap into place,
with the scan count and swap count shown separately.

**Verdict rules.** The final array is sorted; the swap count is at most n minus one; the scan count
is quadratic regardless of input order; the standard form is not stable, and a stability probe that
passes indicates the wrong implementation. The check recomputes sortedness and reports the counts.

### 5.5 Shell sort

**What it is, and why it matters.** An insertion sort generalized to compare elements far apart
first, which knocks down long-distance disorder cheaply and gives a simple subquadratic sort.

**Outline.** The gap sequence and the gapped insertion sort over each subsequence; the last pass
with gap one is an ordinary insertion sort over a now-nearly-sorted array; the cost depending
entirely on the gap sequence (the original halving gives O(n^2) worst, Hibbard and Sedgewick's
sequences do better, and some are proven near n to the three halves); in-place operation and the
loss of stability; the simplicity against a proper merge sort.

**Interactive.** A sort stepper where the reader picks a gap sequence and watches the gapped passes,
with the inversion count dropping pass by pass.

**Verdict rules.** Each pass insertion-sorts the subsequence at the chosen gap; the final gap is
one; the final array is sorted; the reported comparison count follows the chosen gap sequence. The
check recomputes sortedness and reports whether the gap sequence ended at one.

### 5.6 Merge sort

**What it is, and why it matters.** A divide-and-conquer sort that splits the array, sorts each
half, and merges, giving guaranteed n log n time and a stable order, at the cost of extra memory.

**Outline.** The divide, conquer, and merge steps and the merge of two sorted runs; the guaranteed
n log n in the best, worst, and average case; stability; the linear extra space (and the in-place
variants that are slower); top-down (recursive) against bottom-up (iterative) forms; the mergesort
of linked lists, where it needs no extra space; the external merge sort and its multi-way merge for
data larger than memory; the merge step as the heart of timsort.

**Interactive.** A sort stepper: the reader steps the splits and the merges, watching the runs grow
and the merge choose the smaller head with ties keeping the left run.

**Verdict rules.** The output is sorted and stable; the recursion tree has depth logarithmic in the
input; the merge of two sorted runs produces a sorted run; the total comparisons stay within n log
n. The check recomputes the sort and reports whether stability held on equal keys.

### 5.7 Quicksort

**What it is, and why it matters.** A sort that partitions around a pivot and recurses, the fastest
comparison sort in practice on average because its inner loop is cache friendly.

**Outline.** The partition step (Lomuto and Hoare schemes) and the pivot placement; the average
n log n and the worst quadratic case on already-sorted input with a bad pivot; pivot selection
(first, last, median-of-three, random) as the defence; the three-way partition for many equal keys;
the in-place operation and the loss of stability; introsort as the production fix (switch to
heapsort on a bad recursion depth); the tail-call and smaller-half-first recursion to bound the
stack; why it usually beats merge sort on arrays.

**Interactive.** A sort stepper where the reader picks the pivot rule and the partition scheme,
steps the partition, and sees the recursion. A worst-case probe feeds sorted input to the
first-element pivot and shows the quadratic blow-up, then the median-of-three fix.

**Verdict rules.** Each partition places the pivot correctly and leaves every left element no larger
and every right element no smaller; the recursion sorts both sides; the output is sorted; on a probe
sequence the chosen pivot rule avoids the adversarial worst case (or the check flags it). The check
recomputes the partition boundary and reports the first element on the wrong side.

### 5.8 Heapsort

**What it is, and why it matters.** A sort that builds a heap and repeatedly extracts the extreme,
giving guaranteed n log n time in place, the safe worst-case choice.

**Outline.** The build-heap phase (linear, bottom-up) and the repeated extract-max phase; the place
the extracted maximum at the end and shrink the heap; the guaranteed n log n in every case and the
constant-space in-place operation; the loss of stability; the cache behaviour that leaves it slower
than quicksort in practice despite the better worst case; its role as the fallback inside introsort.

**Interactive.** A sort stepper over the array and the heap together: the reader builds the heap,
then steps the extract and sift-down, watching the sorted tail grow at the end of the array.

**Verdict rules.** The build phase leaves a valid heap; each extract returns the current maximum;
the sorted suffix grows by one each step; the output is sorted; the comparison count stays within
the n log n bound. The check recomputes the heap relation and reports the first extract out of
order.

### 5.9 Counting sort

**What it is, and why it matters.** A sort that counts occurrences of each key and lays them out in
order, linear in the input plus the key range, and stable, which is why radix sort is built on it.

**Outline.** The count array over the key range; the prefix sum that gives each key its position;
the stable placement when filling the output from the back; linear time in the input plus the range
(n plus k); the requirement of integer keys in a bounded range and the memory the range costs; the
stable variant as the digit sort inside radix; the comparison model it steps outside.

**Interactive.** A sort stepper: the reader fills the count array, computes the prefix sums, and
places the elements, watching equal keys keep their order.

**Verdict rules.** The output is sorted; equal keys keep input order (stability); the counts sum to
the input length; the reported time is linear in n plus the key range. The check recomputes the
counts and reports the first key whose placement breaks order or stability.

### 5.10 Radix sort

**What it is, and why it matters.** A sort that sorts by one digit at a time, least significant
first, using a stable pass each time, giving linear time in the number of digits for fixed-width
keys.

**Outline.** The least-significant-digit method with a stable counting sort per digit; the
most-significant-digit method and its recursive bucketing; the base and the number of passes; the
linear cost in digits times the length plus the base; the requirement of fixed-width keys or strings
and the stable pass underneath; the uses on integers, fixed strings, and old punch-card machinery;
the string variant (Sedgewick) and its role with tries.

**Interactive.** A sort stepper: the reader picks the base and the digit order, steps each pass, and
watches the keys become sorted from the least significant digit up.

**Verdict rules.** Each pass is a stable sort on one digit; after the last pass the keys are fully
sorted; the pass count equals the digit count in the chosen base; ties within a pass keep the order
from the previous pass. The check recomputes each pass and reports the first key whose digit order
is wrong.

### 5.11 Bucket sort

**What it is, and why it matters.** A sort that scatters elements into buckets by value range and
sorts each bucket, linear on average for uniformly distributed data.

**Outline.** The bucket count and the value range each bucket covers; the scatter, the per-bucket
sort, and the concatenation; the linear average time for a uniform distribution and the quadratic
worst case when all elements land in one bucket; the stability when each bucket is sorted stably;
the memory of the buckets; the relation to counting sort (buckets of width one) and radix sort.

**Interactive.** A sort stepper where the reader sets the bucket count and a distribution, watches
the scatter, and sees the per-bucket sizes. A uniform-versus-skewed toggle shows the average case
against the collapse.

**Verdict rules.** Every element lands in the bucket covering its value; each bucket is sorted; the
concatenation is sorted; the bucket sizes stay balanced for a uniform input and collapse for a
skewed one. The check recomputes the bucket of each element and reports the first misrouted value.

### 5.12 Hybrid and adaptive sorts

**What it is, and why it matters.** The sorts a real library ships, which combine a fast average
sort with a safe fallback and exploit the order already in the data, and which are what a reader
actually calls when they sort.

**Outline.** Timsort: find or build natural runs, extend short runs with insertion sort, merge runs
with galloping, stable and adaptive and the Python and Java default; introsort: quicksort with a
depth limit that switches to heapsort and a small-range switch to insertion sort, the C++ choice;
pattern-defeating quicksort and the modern refinements; the small-array cutoff that every library
uses; the lesson that the asymptotics are the same and the constant and adaptability decide; the
stability guarantees each hybrid offers.

**Interactive.** A sort stepper where the reader feeds nearly-sorted, reversed, and random inputs to
timsort, introsort, and plain quicksort and watches the run detection and the merge schedule change
with the input. A comparison chart sums the passes per input.

**Verdict rules.** The output is sorted and, where claimed, stable; timsort detects the existing
runs and their number drives the merge count; introsort's depth limit forces a switch to heapsort
before the quadratic case; the small-range cutoff routes short inputs to insertion sort. The check
reports the first input whose run count or depth limit does not match the algorithm's rule.

---

## 6. Searching

Finding a key in an ordered collection. The family is the ground the problem sits on, binary search
itself, and the variants that a working engineer actually meets.

### 6.1 The searching ground

**What it is, and why it matters.** The frame the search variants sit in: the linear scan, the
sorted precondition that binary search needs, and the choice of search structure by what is known
about the data.

**Outline.** Linear search and its linear cost with no precondition; binary search's requirement of
sorted order and random access, and its failure on a linked list; the comparison model and the
logarithmic lower bound; the choice among a sorted array, a hash table, and a balanced tree by
whether order is needed; the cost of keeping data sorted against the cost of each search; the
distinction between searching for presence and searching for a position.

**Interactive.** A chart and slider: the reader sets the size and sees the step count of linear
against binary search diverge, on the existing chart primitive. No builder, because the lesson is
the growth difference rather than a structure to assemble.

**Verdict rules.** Not a builder. The chart is checked by the counter: the reported steps for linear
search are the index reached, and for binary search are the halvings, both matching a reference
count. A claim that binary search works on unordered input is the finding.

### 6.2 Binary search

**What it is, and why it matters.** A search that halves the sorted range at each step, finding any
key in logarithmic comparisons, which turns a sorted array into a fast lookup table.

**Outline.** The invariant that the answer lies within the current low and high bounds; the midpoint
comparison and the range halving; the logarithmic cost; the correct midpoint (`low + (high - low) / 2`)
that avoids integer overflow; the loop-termination and off-by-one traps that make it the most
fumbled correct algorithm; the recursive and iterative forms; the requirement of random access;
searching the answer space rather than an index as the generalization.

**Interactive.** A search stepper over a sorted array: the reader picks the target and steps the
halving, watching the range shrink and the index arithmetic on each step, with the trap cases (empty
range, single element, both ends) available.

**Verdict rules.** The search returns the correct index for a present key and not-found for an
absent one; the range strictly shrinks each step; the midpoint never overflows for the extreme
input; the loop ends for every input including the empty array. The check runs the reader's trace
against a reference and reports the first input whose result differs.

### 6.3 Binary search variants: bounds

**What it is, and why it matters.** The variants that return where a key belongs rather than whether
it exists, the lower and upper bound and the first and last occurrence, which is what counting,
ranges, and insertion position need.

**Outline.** Lower bound (the first index not less than the key) and upper bound (the first index
greater), as the two primitives; the count of occurrences as the difference; the first and last
occurrence of a duplicate run; the invariant-based formulation that avoids the special cases; the
use in insertion, in range queries, and in the `std::lower_bound` family; the relation to
bisection over a predicate.

**Interactive.** A search stepper in bounds mode: the reader targets a duplicated value and steps
each bound, watching the pointer land on the first and the last copy, then reads the count.

**Verdict rules.** Lower bound returns the first index whose value is not less than the key; upper
bound the first strictly greater; lower bound is never greater than upper bound; the difference is
the occurrence count. The check compares both bounds against a reference and reports the first
disagreement.

### 6.4 Binary search on rotated and bitonic arrays

**What it is, and why it matters.** The variants for arrays that are sorted then rotated or that
rise then fall, where a plain binary search fails because the order is no longer global.

**Outline.** The rotated sorted array as two sorted runs and the modified search that decides which
half is sorted; finding the rotation point (the minimum) as its own binary search; the bitonic
(mountain) array and the peak-finding variant; the requirement that the array holds distinct values
for the simple form and the duplicate case that complicates it; the peak-finding in an unsorted
array as the same move.

**Interactive.** A search stepper where the reader rotates a sorted array and runs the modified
search, watching the half-choice logic on each step, then finds the rotation point.

**Verdict rules.** The array is confirmed as a rotation of a sorted run; the search returns the
correct index for a present key; each step identifies the sorted half correctly before discarding
the other; the rotation point is the true minimum. The check recomputes the pivot and reports the
first step that discarded the half holding the key.

### 6.5 Binary search on the answer

**What it is, and why it matters.** Searching over the space of possible answers with a monotone
predicate rather than over an array index, the trick behind a large class of optimization problems.

**Outline.** The monotone predicate (true for all values above a threshold or all below); the
binary search over the value range given the predicate; the min-max and max-min framing that turns
an optimization into a feasibility test; worked instances (minimum capacity, integer square root,
the smallest divisor); the bound on the search range and the cost of the predicate per step.

**Interactive.** A stepper over a value range with a predicate: the reader sets the predicate and
steps the bisection, watching the feasible and infeasible regions collapse to the threshold.

**Verdict rules.** The predicate is monotone on the search range; the returned value is the exact
threshold where it flips; the search range contains the answer; the final value satisfies the
predicate and the value below it does not. The check scans the range and reports the first step that
bisected the wrong half.

### 6.6 Interpolation search

**What it is, and why it matters.** A search that estimates the position from the value, using the
uniform spread of the data, reaching logarithmic-logarithmic time on uniformly distributed keys.

**Outline.** The interpolation formula that guesses the index from the value and the endpoints; the
logarithmic-logarithmic average for a uniform distribution; the linear worst case on a skewed
distribution; the relation to binary search as the uniform special case; when the data is uniform
enough to justify it and when binary search is the safer default.

**Interactive.** A search stepper where the reader picks a distribution (uniform or skewed) and
steps the interpolation, comparing the step count against binary search on the same data.

**Verdict rules.** Each step interpolates the position from the two endpoint values and the target;
the range shrinks each step; the average step count on a uniform input beats binary search; on a
skewed input the worst case is linear and is shown. The check compares the step count against a
reference and reports the first bound that failed to shrink.

### 6.7 Exponential (galloping) search

**What it is, and why it matters.** A search that first doubles a bound to bracket the target, then
binary searches inside, the right tool when the target is near the start or the list has no known
size.

**Outline.** The doubling that finds a bound containing the target, then a binary search inside; the
cost logarithmic in the position rather than the length, which is why it wins when the target is
near the front; the use on unbounded or streaming lists with no known length; the galloping mode in
timsort's merge; the contrast with a plain binary search that always pays the full logarithm.

**Interactive.** A search stepper where the reader places the target near the front or the back and
watches the doubling bound and the step count, comparing against binary search.

**Verdict rules.** The doubling finds a bound that contains the target before the binary phase; the
binary phase searches only within that bound; the total steps are logarithmic in the target's
position; the result is correct for a target near either end. The check compares against a
reference and reports the first target whose bound or result is wrong.

### 6.8 Ternary search

**What it is, and why it matters.** A search that splits into three parts, mostly useful for finding
the maximum or minimum of a unimodal function rather than a discrete key.

**Outline.** The two midpoints and the third removed each step; the logarithmic base three cost; why
it is worse than binary search for a discrete key (more comparisons per halving of the search space)
and better only in the sense of fewer iterations, not fewer comparisons; its real use for a unimodal
(rises then falls) continuous function; the relation to binary search on a derivative.

**Interactive.** A stepper over a unimodal function: the reader steps the two midpoints and sees the
interval shrink toward the maximum, then runs binary search on the same function and compares
comparisons.

**Verdict rules.** The function is unimodal on the interval; the two midpoints bracket the extreme;
the interval shrinks to the extremum; the reported comparisons per iteration match the ternary
rule. The check evaluates the function and reports the first step that discarded the side holding
the extremum.

---

## 7. The analysis ground

The ground the structures and algorithms above rest on. This material is shared with the complexity
module that already exists in the spine (module 39), which owns the headline treatment, so these
pages are the deeper sub-topics that a full course covers and the module's summary only names.

### 7.1 The asymptotic family

**What it is, and why it matters.** The notation that compares functions by growth, which is the
language every cost claim above is written in.

**Outline.** Big O as an upper bound and Omega as a lower bound and Theta as both; little-o and
little-omega as strict bounds; the formal definitions with the constants and the threshold; the
ordering of the common classes (constant, logarithmic, linear, n log n, quadratic, cubic,
exponential); the algebra (sums, products, the drop of lower-order terms); the misuse of O as "on
the order of" in loose speech; the growth chart as the picture.

**Interactive.** A slider and chart on the existing chart primitive: the reader sets the size and
the constants and sees the classes cross, the crossover point between two classes shown. No builder,
because the lesson is the shape of the curves.

**Verdict rules.** Not a builder. The chart is checked by the comparator: a claimed bound holds only
if the ratio stays within the constant past the threshold, and a claimed tight bound fails when a
smaller class also satisfies it. A claim of Theta where only O holds is the finding.

### 7.2 Best, worst, and average case

**What it is, and why it matters.** The three inputs over which a cost is measured, which decide
whether a sort is fast on the data a program actually holds.

**Outline.** The worst case as the guarantee and the best case as the floor and the average as the
cost over a stated input distribution; the average over a uniform permutation for sorts; the input
patterns that trigger each case (sorted, reversed, all-equal); the difference between average case
and amortized (amortized bounds a sequence whatever the order, average assumes a distribution); the
problem's own best and worst bounds against a specific algorithm's; the honest practice of caring
about the input a program sees.

**Interactive.** A chart on the existing primitive: the reader picks an algorithm and an input
distribution and sees the three cases plotted, with a slider over the input's sortedness.

**Verdict rules.** Not a builder. The chart is checked by the counter: the reported best, worst, and
average counts match a reference over sampled inputs; a claimed average that ignores its
distribution assumption is flagged. A case claim that contradicts the input pattern is the finding.

### 7.3 Analyzing recursions

**What it is, and why it matters.** The method for turning the cost of a recursive algorithm into a
closed form, which is how the divide-and-conquer sorts and searches above are bounded.

**Outline.** The recurrence relation from the algorithm (the subproblems, their size, and the work
between them); the substitution method; the recursion tree and the sum over levels; the Master
theorem and its three cases (the work dominated by the leaves, balanced, or by the root); the
divide-and-conquer recurrences it settles (merge sort, binary search, the maximum-subarray split);
the Akra-Bazzi generalization for uneven splits; the common pitfalls (the base case, floors and
ceilings).

**Interactive.** A recursion-tree stepper: the reader sets the recurrence and watches the tree
expand by level with the work per level summed, then reads the dominant level.

**Verdict rules.** The expansion matches the recurrence at every node; the sum over levels equals
the total work; the dominant level matches the Master-theorem case. The check recomputes the tree
sum and reports the first level whose sum is wrong.

### 7.4 Amortized analysis

**What it is, and why it matters.** The bound on the average cost of an operation over a worst-case
sequence, the promise that makes a dynamic array and a union-find safe to rely on.

**Outline.** The three methods (aggregate, accounting or banker's, and potential); the guarantee
over any sequence rather than over a distribution; worked instances (the dynamic array append, the
binary counter, the union-find bound, and the move-to-front or splay argument); the distinction
from average case; the cost an individual operation can still have and the sequence bound that
covers it; the latency consequence of the occasional expensive operation on a hot path.

**Interactive.** A sandbox with a live amortized counter: the reader runs a dynamic array's
appends, a binary counter's increments, or a union-find's operations and watches the expensive
operation and the running average. The potential function is drawn climbing and dropping with each
expensive operation.

**Verdict rules.** The total cost over the run is bounded by the operation count times the amortized
cost; an individual expensive operation is allowed but its cost is charged to the cheap ones before
it; the potential never goes negative for the stated function; the running average settles to the
amortized bound. The check reports the first operation whose charged cost exceeds the potential
available.

### 7.5 Lower bounds and the adversary argument

**What it is, and why it matters.** The proof that no algorithm can beat a cost for a problem, the
reason the sorting bound is not a failure of effort but a wall.

**Outline.** The decision tree and its leaf count as the argument for the sorting bound; the
adversary method that feeds answers to keep the algorithm guessing; the information-theoretic count
of distinguishable outcomes; the lower bound of a problem against the best known algorithm's upper
bound and the gap between them; the algebraic decision tree and the harder models; the reduction
that transfers a lower bound from one problem to another; the examples a course proves (sorting,
searching an unordered list, the element-distinctness style arguments).

**Interactive.** A decision-tree stepper: the reader sees the tree of comparisons a sort makes and
the reachable leaves, and counts the leaves against the number of input orders, with the bound
shown. No builder, because the lesson is the counting argument.

**Verdict rules.** Not a builder. The stepper is checked by the counter: the number of leaves must
reach the number of possible outputs for the algorithm to be correct, and a claimed lower bound is
satisfied only if no algorithm with fewer leaves is correct. A bound contradicted by a working
counterexample is the finding.

### 7.6 Space complexity

**What it is, and why it matters.** The memory an algorithm needs beside its input, which decides
whether it fits and whether it can run in place.

**Outline.** Auxiliary space against total space; in-place as constant auxiliary space; the space
of the recursion stack for a recursive algorithm; the space-time trade (a hash table trades memory
for speed, an index trades writes for reads); the memory hierarchy and why locality is a space
effect on the constant; the space of the structures above (the adjacency matrix against the
adjacency list, the trie's chains); the streaming model where memory is far below the input and the
approximate structures (the Bloom filter) that answer with a small error.

**Interactive.** A slider and chart: the reader sets the input size and the structure and sees the
memory of each plotted, with the in-place against extra-space sorts and the two graph
representations side by side. No builder, because the lesson is the memory profile.

**Verdict rules.** Not a builder. The chart is checked by the accountant: the reported auxiliary
space must exclude the input, the in-place sort's extra space must stay constant, and the two graph
representations must match their formulas (vertices plus edges against vertices squared). A space
claim that counts the input as auxiliary is the finding.

---

## 8. Final counts

- **Linear structures: 8** (section 1).
- **Hash tables: 6** (section 2).
- **Trees: 12** (section 3).
- **Graphs: 7** (section 4).
- **Sorting: 12** (section 5: the ground, ten algorithms, and the hybrids).
- **Searching: 8** (section 6).
- **The analysis ground: 6** (section 7).
- **Total sub-topics: 59.**

The ten algorithms in section 5 are bubble, insertion, selection, shell, merge, quicksort, heapsort,
counting, radix, and bucket sort. The two hybrids, timsort and introsort, share one page with the
adaptive family. Every comparison sort carries its mechanism and its best, average, and worst cost
in its outline; the three non-comparison sorts carry the range they need and the way they step
outside the comparison bound.

The build-mode interactives named across the document reduce to a small set: eleven builders
(`array-builder`, `list-builder`, `stack-builder`, `queue-builder`, `deque-builder`, `hash-builder`,
`bst-builder`, `avl-builder`, `rb-builder`, `heap-builder`, `graph-builder`) plus the shared
`btree-builder`, `trie-builder`, `segment-builder`, `unionfind-builder`, and `pathfinder`, and the
steppers and sandboxes built on them. Every builder is the same canvas and check shape the site
already uses for the system-design build-your-own, with structure invariants in place of the
component checks.

---

## 9. Mapping onto module 38, and where it must split

Module 38 in `packages/curriculum/src/tracks.ts` is today one page:

```
id: '38', slug: 'algorithms-and-data-structures', title: 'Algorithms and data structures',
summary: 'Arrays, lists, hash tables, trees, graphs, sorting, searching, and choosing the right
structure for the job.', requires: ['12'], lab: '38-algorithms'
```

Its content (`apps/site/src/content/38.md`) is a survey: arrays, linked lists, hash tables, trees,
graphs, sorting, and searching in about 147 lines. That is the right read for a survey, and it is
far too little for 59 sub-topics. The family counts make the split forced: no single page holds
linear structures, hashing, twelve trees, seven graph problems, twelve sorts, eight searches, and
the analysis ground at the depth each needs.

### The split

The material splits into **five modules** for what module 38 owns today, plus the analysis ground
that belongs in the existing complexity module. Ordered, with proposed slugs:

| Module | New or existing | Covers (taxonomy sections) | Sub-topics |
|--------|-----------------|----------------------------|-----------|
| `linear-structures-and-hashing` | module 38, repurposed | 1 and 2 | 14 |
| `trees-and-heaps` | new | 3 | 12 |
| `graphs` | new | 4 | 7 |
| `sorting` | new | 5 | 12 |
| `searching` | new | 6 | 8 |
| `complexity` | module 39, extended | 7 | 6 |

The four new modules are the split. Module 38 keeps its id and is narrowed to linear structures and
hashing (the two families that share the array layout and the cost-per-operation story and read well
together). Module 39 already exists as `complexity` with the summary "Big O, the cost model behind
it, amortised analysis, and why the constant matters when n is small"; section 7 gives it the six
deeper pages it currently only names, so no new module is needed for the analysis ground.

Why these five and not one page per family: the trees family (12 sub-topics) covers AVL, red-black,
B-tree, B+-tree, heap, priority queue, trie, segment tree, and union-find, which is a full course
chapter on its own and is not the same lesson as linear structures. The sorting family (12) and the
searching family (8) are each a coherent chapter. The graphs family (7) is coherent but smaller and
could sit beside searching if a shorter spine is wanted, though it reads better alone.

### The id question, and the two options

The five modules have a dependency order that does not match their current ids. Module 39 sits at
id 39 today, and modules 40 to 47 follow it. Adding four modules between 38 and 39 shifts every id
from 39 upward by four, exactly the renumber the runtime track did when it opened a slot. That
renumber is mechanical but touches every `requires` list that names a shifted id, so it is a
coordinated change, not a per-module one.

Two options, both recorded here so the coordinator picks with the consequence in view:

1. **Insert after 38 and renumber.** The five modules become 38 to 42, the old complexity module
   moves to 43, and modules 40 to 47 (now 44 to 51) shift by four. This keeps the reading order
   exact but rewrites the ids and the `requires` lists across the software track in one change.
2. **Append at the end of the software track.** The four new modules take the next free ids after
   the current last module of the track. This leaves every existing id and `requires` list untouched
   and costs only the reading order, since the new modules would render after the later software
   modules rather than in dependency order. The track lede and the `requires` edges carry the order
   instead.

Recommendation: option 1, because the site's spine is a dependency order and the whole point is that
a module assumes the ones above it. Module 39 depends on the structures, and putting sorting and
graphs after the databases module would break the invariant the curriculum is built on. Option 2 is
the cheaper edit if the renumber is judged too wide for one pass.

### Dependencies to set

- `linear-structures-and-hashing` (38) requires module 12 (`memory-hierarchy`), as module 38 does
  today, because the layout-and-cache story it teaches is module 12's.
- `trees-and-heaps` requires `linear-structures-and-hashing`.
- `graphs` requires `linear-structures-and-hashing` (for the array and list backing) and, for
  shortest paths and MST, `trees-and-heaps` (for the priority queue and union-find).
- `sorting` requires `linear-structures-and-hashing` and `trees-and-heaps` (heapsort and the
  priority queue).
- `searching` requires `linear-structures-and-hashing` and `sorting` (binary search needs sorted
  data).
- `complexity` (module 39) now requires all five, since it bounds all of them. Today it requires
  only 38; that edge becomes the five.

### What the current module 38 content becomes

The prose in `apps/site/src/content/38.md` is not thrown away. Its opening survey becomes the lede
of `linear-structures-and-hashing` and is cut to the two families that module now owns. Its array,
linked-list, and hash-table sections move into that module almost intact and gain the sub-topic
detail above. Its tree, graph, sorting, and searching sections move to the four new modules and are
expanded from a paragraph each into the outlines above. Its lab (`labs/38-algorithms/`) already
builds a hash map, an AVL tree, and a graph search; that lab stays with module 38 for the hash map
and is joined by labs for the new modules (a balance tree lab for `trees-and-heaps`, a graph lab for
`graphs`, a sort lab for `sorting`, a search lab for `searching`), following the site's rule that a
module's lab is what a reader builds by hand.

### The one thing the split must not lose

The current module 38 ends on the choosing-a-structure method ("write down the operations the
program actually performs, and how often, then pick the structure whose costs line up") and the
"layout beats cleverness" lesson, which is the thread that ties the whole family to module 12 and to
the latency story the site is about. That method should be stated in the lede of
`linear-structures-and-hashing` and echoed in a closing "choosing a structure" section of each new
module, so a reader who only reads one of the five still gets the decision rule and not just the
structures.

---

## 10. References

- Cormen, Thomas H., Charles E. Leiserson, Ronald L. Rivest, and Clifford Stein. *Introduction to
  Algorithms*. 4th ed. MIT Press, 2022. (part and chapter structure; red-black trees, B-trees,
  heaps, amortized analysis, graph algorithms, lower bounds)
- Sedgewick, Robert, and Kevin Wayne. *Algorithms*. 4th ed. Addison-Wesley, 2011. (chapter and
  section structure: fundamentals, sorting, searching, graphs, strings)
- Sedgewick, Robert, and Kevin Wayne. *Algorithms*, 4th ed., booksite. algs4.cs.princeton.edu.
  (chapter outline and the union-find, red-black tree, and trie sections)
- Sedgewick, Robert, and Philippe Flajolet. *An Introduction to the Analysis of Algorithms*. 2nd ed.
  Addison-Wesley, 2013. (analysis, recurrences, generating functions)
- Aho, Alfred V., John E. Hopcroft, and Jeffrey D. Ullman. *Data Structures and Algorithms*.
  Addison-Wesley, 1983. (data-structure framing)
- Knuth, Donald E. *The Art of Computer Programming*, Volume 1 (Fundamental Algorithms) and
  Volume 3 (Sorting and Searching). Addison-Wesley. (sorting and searching analysis)
- Skiena, Steven S. *The Algorithm Design Manual*. 3rd ed. Springer, 2020. (catalog framing and
  use-in-practice notes)
- Goodrich, Michael T., Roberto Tamassia, and Michael H. Goldwasser. *Data Structures and
  Algorithms in Python*. Wiley, 2013. (implementation-level structure treatment)
- MIT OpenCourseWare. *6.006 Introduction to Algorithms*, Spring 2020. Lecture calendar.
  ocw.mit.edu. (the working course order: data structures, sorting, hashing, linear sorting, binary
  trees and AVL, heaps, BFS, DFS, shortest paths, Bellman-Ford, Dijkstra, Johnson, complexity)
- Hug, Josh. *CS 61B Data Structures*, UC Berkeley. sp21.datastructur.es. (second course outline,
  implementation-heavy)
- *cp-algorithms*. cp-algorithms.com. (segment tree, lazy propagation, union-find variants, and the
  competitive structures outside a first course)
- Dijkstra, E. W. "A note on two problems in connexion with graphs." *Numerische Mathematik* 1,
  1959. (shortest paths)
- Prim, R. C. "Shortest connection networks and some generalizations." *Bell System Technical
  Journal*, 1957. (minimum spanning tree)
- Kruskal, J. B. "On the shortest spanning subtree of a graph." *Proceedings of the AMS*, 1956.
  (minimum spanning tree)
- Bellman, R. "On a routing problem." *Quarterly of Applied Mathematics*, 1958. (shortest paths
  with negative edges)
- Floyd, R. W. "Algorithm 97: Shortest path." *Communications of the ACM*, 1962. (all-pairs
  shortest paths)
- Johnson, D. B. "Efficient algorithms for shortest paths in sparse graphs." *Journal of the ACM*,
  1977. (all-pairs by reweighting)
- Tarjan, R. "Depth-first search and linear graph algorithms." *SIAM Journal on Computing*, 1972.
  (strong components)
- Tarjan, R. "Efficiency of a good but not linear set union algorithm." *Journal of the ACM*, 1975.
  (the union-find near-constant bound)
- Tarjan, R., and J. van Leeuwen. "Worst-case analysis of set union algorithms." *Journal of the
  ACM*, 1984. (the matching lower bound)
- Fredman, M., and R. Tarjan. "Fibonacci heaps and their uses in improved network optimization
  algorithms." *Journal of the ACM*, 1987. (mergeable priority queues)
- Pagh, R., and F. Rodler. "Cuckoo hashing." *Journal of Algorithms*, 2004. (open addressing)
- Gonnet, G., and J. Munro. "Efficient ordering of hash tables." *SIAM Journal on Computing*, 1979.
  (ordered hashing)
- Peters, T. "Timsort." CPython source and description, 2002. (the adaptive hybrid sort)
- Musser, D. "Introspective sorting and selection algorithms." *Software: Practice and Experience*,
  1997. (introsort)
