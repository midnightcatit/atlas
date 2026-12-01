# Lab 06: the memory hierarchy

The companion code for module 06. A set-associative cache simulator: an address is
cut into a tag, an index, and an offset, the index picks a set, the tag confirms a
hit, and a full set evicts its least recently used line.

The layering, bottom to top:

1. **A cache you configure.** Total size, associativity, and line size go in; the
   number of sets falls out. Each line tracks a tag and a last-used tick.
2. **The lookup.** Split the address, select the set by index, compare the tag
   against the ways, and count a hit or a miss.
3. **LRU replacement.** On a miss into a full set, evict the way untouched for the
   longest.
4. **Traces.** Sequential, strided, and looping address streams, plus a conflict
   pattern that deliberately collides on one set.
5. Tests that pin a known trace to an exact hit and miss count, so the accounting
   is checked and not just printed.

The point of running the same trace at one, two, and four ways is that the hit
count changes while the trace does not. A direct-mapped cache thrashes on the
conflict trace; a two-way cache of the same total size absorbs it. That is the one
job associativity has.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `cache`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/cache
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_cache as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
