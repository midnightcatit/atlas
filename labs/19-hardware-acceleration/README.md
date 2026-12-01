# Lab 19: hardware acceleration

The companion code for module 19. A batching model for an accelerator, so the
launch-versus-throughput trade is a number rather than a slogan, and a small
stage-cost model for a hardware pipeline.

The layering, bottom to top:

1. **A batch count.** How many fixed-size batches a stream of items needs, which
   is what decides how many times the launch cost is paid.
2. **A time model.** Total time is the launch cost per batch plus the per-item
   cost times the items, so the fixed overhead is visible next to the variable.
3. **Throughput and per-item overhead.** The two numbers that move in opposite
   directions as the batch grows, which is the whole trade in one place.
4. **A pipeline model.** The sum of per-stage latencies, fixed for every item,
   which is what makes a hardware pipeline deterministic.
5. Tests that pin a known arrival count to exact batch and time values, and
   confirm the launch is paid once per batch.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/hardware_acceleration
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_accel as t; [getattr(t, n)() for n in sorted(dir(t)) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
