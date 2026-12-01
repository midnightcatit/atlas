# Lab 13: the kernel network stack and kernel bypass

The companion code for module 13. A single-producer single-consumer packet ring and a
copy-count model, so the ring that every bypass path is built around and the copies
that every bypass path removes are both things you ran.

The layering, bottom to top:

1. **The ring.** A fixed power-of-two buffer with a producer and a consumer index.
   The producer publishes its index only after the slot is written, the consumer only
   after the slot is read.
2. **Backpressure.** A full ring refuses the push, and the dropped count is the cost
   of a producer ahead of its consumer.
3. **The drain loop.** A poll-mode consumer pulls a batch per pass, versus one packet
   per wake-up.
4. **The copy model.** Each receive path as a number of software copies per byte and
   a number of syscalls per message, which is the module's chart in code.
5. Tests that pin the ring to an exact order and drop count, and the copy model to
   the counts.

The point of draining in batches is that the per-pass cost is amortized over the
batch, which is the same idea as NAPI in the kernel and the same reason a poll-mode
driver wins at high message rates.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/ringpath
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_ringpath as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
