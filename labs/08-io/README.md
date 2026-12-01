# Lab 08: storage and I/O

The companion code for module 08. The cost of crossing from the CPU to a device, in three pieces you build yourself.

The layering, bottom to top:

1. **A latency model.** Add a per-stage cost for the read path and see a single device crossing dominate the total. The stage figures are illustrative, not a datasheet.
2. **Disk scheduling.** Simulate FCFS, SSTF, and SCAN over a request queue and report total head movement. The same queue costs very different amounts depending on the order.
3. **DMA versus programmed I/O.** Count the CPU operations per byte, so the per-byte cost of a hand-copied transfer is visible next to a fixed DMA setup.
4. Tests that pin a known request queue to an expected total movement, so the scheduling math is checked and not just printed.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `io`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/io
```

Python:

```bash
cd python
python3 demo.py
python3 -c "import test_io, inspect; [f() for n, f in inspect.getmembers(test_io, inspect.isfunction) if n.startswith('test_')]"
```

The Python module is named `io.py`, which collides with the standard library `io`. The test and demo files load it by path for that reason, so `import io` in your own code would get the standard library and not this lab.
