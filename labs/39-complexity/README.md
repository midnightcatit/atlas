# Lab 33: complexity

The companion code for module 39. Instead of timing code, it counts the operation
the theory predicts will dominate, then doubles the input and checks the ratio.

Four routines, each returning the number of comparisons it made:

- **linear search** and **binary search**, over a list and a sorted list,
- **insertion sort** and **merge sort**, over a list.

## The method

For each routine, run it at size n and size 2n and compare the counts. The class
predicts the ratio:

- linear search: about 2,
- binary search: about a flat +1 per doubling,
- insertion sort on reversed input: about 4,
- merge sort: about n log n, so a little over 2.

Counting operations rather than reading a clock makes this deterministic, so the
tests assert the ratios exactly instead of tolerating noise.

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

- The measured ratio for each routine matches its predicted complexity.
- Merge sort returns a correctly sorted list, so the count is not the only thing
  checked.
