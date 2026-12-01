# Lab 32: algorithms and data structures

The companion code for module 32. Three structures, written out, each with the
property the module argues for:

1. **Hash map** with separate chaining and a resize policy. Average constant-time
   insert, get, and remove, with the load factor kept in check.
2. **AVL tree**, a balanced binary search tree that keeps its height logarithmic
   even when keys arrive in sorted order, using rotations.
3. **Graph search**: breadth-first and depth-first traversal over an adjacency
   list, each returning the order the vertices were visited.

The Python version is the verified one. The Rust version mirrors it.

## The layering, bottom to top

- A deterministic hash (FNV-1a) so bucket placement is reproducible.
- A bucket array and chains, with a resize when the load factor crosses a bound.
- A tree node with a height, and the four rotation cases an AVL insert needs.
- A queue for BFS and a stack for DFS, both over the same adjacency list.

## Run it

Rust:

```bash
cd rust
cargo test
```

Python:

```bash
cd python
python demo.py
python -m pytest -q   # if pytest is installed
```

## What the tests pin

- The map round-trips values, overwrites, removes, and survives a resize.
- Sorted inserts leave the tree sorted in order and short (the AVL height bound),
  which a plain binary search tree would fail.
- BFS returns a known layer order, and DFS returns a known dive-and-backtrack
  order, over one fixed graph.
