# Lab 00: bits and gates

The companion code for module 06. Build every layer yourself, from one primitive, and let the tests tell you it is right.

The layering, bottom to top:

1. **NAND**, the one primitive.
2. **NOT, AND, OR, XOR, MUX**, each built only from NAND.
3. **Full adder**, then a **ripple-carry adder** for n bits.
4. **D flip-flop**, then an **8-bit register**.
5. A tiny **accumulator machine** that runs a short program.

Each layer is checked against the one below it, and the adder is checked against the machine's own integer arithmetic, so a mistake at the bottom cannot hide at the top.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `bits_and_gates`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/bits_and_gates
```

Python (no dependencies; uses pytest if you have it, otherwise the demo runs standalone):

```bash
cd python
python demo.py
pytest -q        # if pytest is installed
```
