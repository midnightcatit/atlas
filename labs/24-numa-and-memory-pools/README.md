# Lab 18: NUMA, memory pools, and allocation-free paths

The companion code for module 24. A fixed-block memory pool that never calls the
general allocator on the fast path, and a first-touch demonstration that shows how
the node that owns a page is decided.

The layering, bottom to top:

1. **A pool.** One arena carved into equal blocks at construction; a free list
   holds the unused blocks as a stack.
2. **Alloc and free.** Allocating pops a block and freeing pushes it back, both a
   pointer operation with no lock and no kernel call.
3. **Exhaustion is explicit.** When the free list is empty the pool returns "no
   block" instead of growing, so the hot path never faults and the ceiling is
   known up front.
4. **First touch.** A small model of pages and nodes that records, for each page,
   which node wrote it first, then counts how many later accesses cross to the
   other node.
5. Tests that pin the pool to a known allocation count, confirm a freed block is
   reused, and check the first-touch placement for a split layout and a
   single-touch layout.

The lesson is the difference between the two layouts: the same work over the same
buffer has zero remote accesses when each thread touches its own half, and a
remote access on half the pages when one thread touches everything.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/numa_memory_pools
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_memory_pool as t; [getattr(t, n)() for n in sorted(dir(t)) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
