# Lab 02: sequential logic

The companion code for module 02. Feedback is memory; the clock says when it updates. Build each cell yourself and let the tests pin the timing.

The layering, bottom to top:

1. An **SR latch** and a **D latch**, as stateful cells you drive by hand.
2. A **D flip-flop** that samples only on the rising edge, and an **8-bit register**.
3. A **two-flop synchronizer**, showing a value settling over two clock stages.
4. A **`101` sequence detector** as an explicit state machine, stepped one input at a time.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `sequential_logic`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/sequential_logic
```

Python:

```bash
cd python
python demo.py
python -m pytest -q   # if pytest is installed
```
