# Lab 17: lock-free data structures and the ring buffer

The companion code for module 23. A single-producer single-consumer ring buffer:
two free-running cursors, a power-of-two mask, and a proof that wrapping the ring
never loses or reorders a value.

The layering, bottom to top:

1. **A ring you configure.** A power-of-two capacity; the slot for message `i` is
   `i & (capacity - 1)`, so the wrap is a mask and not a division.
2. **Two cursors.** A read cursor and a write cursor that count messages ever and
   never wrap, so `write - read` is the number in the buffer.
3. **Push and pop.** Push refuses when full and pop refuses when empty, so
   backpressure is explicit rather than silent overwrite.
4. **The ordering proof.** Push a known series through many wraps and pop it back;
   the values and the count must be exactly preserved, in order.
5. Tests that fill the ring, wrap it many times, and step the two cursors by hand
   to check the full and empty boundaries.

The Rust side does the same structure with `AtomicUsize` cursors and `Acquire` /
`Release` orderings, and adds a producer and a consumer thread that run at once,
so the hand-off is exercised across cores. The Python side stays single-threaded
and proves the index arithmetic and the wrap, where the off-by-one bugs live.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/lock_free_ring_buffer
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_ring as t; [getattr(t, n)() for n in sorted(dir(t)) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
