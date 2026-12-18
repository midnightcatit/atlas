# Lab 22: numerical methods and floating point

The companion code for module 28. Two formulas equal on paper are not equal in binary. This lab measures the gap and shows the standard fixes.

The layering, bottom to top:

1. **Machine epsilon** and the **unit in the last place**, checked against `2^-52`.
2. **Catastrophic cancellation**: the naive and stable forms of `(1 - cos x)/x^2`, with the naive form checked to fail and the stable form checked to hold.
3. **Kahan summation** against a plain sum, on terms small enough that plain addition drops every one.
4. A **bisection** root finder and a **Newton** step, checked to agree on a root and to show the different convergence rates.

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
