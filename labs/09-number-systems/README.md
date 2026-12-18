# Lab 03: number systems and arithmetic circuits

The companion code for module 09. Bits do not know what they mean; the conventions here are what turn them into numbers. Build each layer yourself.

The layering, bottom to top:

1. **Two's complement**: sign-extend, negate, and detect **overflow** on add.
2. **Fixed point**: pack and unpack `Qm.n`, and see the resolution floor.
3. **Adders**: a ripple-carry adder and a carry-lookahead adder, checked to agree.
4. A **comparator**, for equality and signed ordering.
5. A **shift-add multiplier**, checked against the language's own multiply.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `number_systems`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/number_systems
```

Python:

```bash
cd python
python demo.py
python -m pytest -q   # if pytest is installed
```
