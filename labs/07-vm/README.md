# Lab 07: virtual memory

The companion code for module 07. A virtual address is split into a page number and an offset; the page number is translated through a two-level page table, and the offset passes through. A small TLB caches recent translations so most accesses skip the walk.

The layering, bottom to top:

1. **Page table.** A two-level tree from virtual page number to physical frame, with a configurable page size. A walk reads both levels.
2. **TLB.** A small, fully associative cache of recent translations with least-recently-used replacement.
3. **MMU.** The TLB in front of the page table, counting hits, walks, and faults over a stream of addresses.
4. **TLB reach.** Entries times page size, the number that shows why huge pages cover so much more.
5. Tests that pin a known address stream to exact hit and walk counts, including the eviction case and the huge-page case.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `vm`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/vm
```

Python:

```bash
cd python
python3 demo.py
python3 -m pytest -q   # if pytest is installed
```
