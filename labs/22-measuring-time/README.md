# Lab 16: measuring time

The companion code for module 22. A monotonic clock you can trust and the
percentile arithmetic you need to describe a latency sample honestly.

The layering, bottom to top:

1. **A monotonic clock.** A wrapper that reads elapsed nanoseconds and never
   reports a negative or decreasing duration, with the reading overhead
   measurable so it can be reported rather than ignored.
2. **A percentile function.** The nearest-rank method: sort the sample, take the
   value at the rank that a given percentage names. p50, p90, p99, p999.
3. **A histogram binner.** Fixed-width bins over the sample, with the counts, so
   the shape of the distribution is visible and not just its summary.
4. **A summary.** Mean, median, tail percentiles, and max, gathered in one place
   so the gap between the mean and the tail is plain.
5. Tests that pin a known sample to exact percentile values and confirm the clock
   never runs backwards.

The point is the difference between the mean and the tail. A sample built to have
a long right tail has a mean that sits inside the fast mass while its p99.9 is an
order of magnitude larger. The percentile code is what makes that visible.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/measuring_time
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_timing as t; [getattr(t, n)() for n in sorted(dir(t)) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
