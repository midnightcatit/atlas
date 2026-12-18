# Lab 15: performance engineering

The companion code for module 21. A stride model that makes the cache cliff a number,
a cache-line padded sharded counter, and a timer helper that reports a median and a
percentile instead of a single run. It is a harness meant to be honest about what it
measures.

The layering, bottom to top:

1. **The stride model.** Count the distinct cache lines a strided walk touches and
   divide by the accesses. Small strides ride one line; a stride at the line size
   touches a fresh line every time.
2. **The sweep harness.** The model over a set of strides, so the shape is a table
   rather than a claim.
3. **The padded counter.** One slot per thread on its own cache line, summed only on
   read, so two threads never share a line.
4. **The timer helper.** Sort the samples and report the median and the 99th
   percentile, because the average hides the tail.
5. Tests that pin the stride counts to hand-worked values, the padding to a cache
   line, and the summary to a known sample.

The point of reporting a median and a tail rather than one number is that a single
run measures the machine's mood, not its speed. Everything in this lab is meant to be
changeable and measured, which is the whole method.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/benchkit
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_benchkit as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
