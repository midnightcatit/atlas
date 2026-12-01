# Lab 04: instruction set architecture

The companion code for module 04. A tiny register machine with a real encoding: an instruction is a 32-bit word, and the opcode says how to read the rest.

The word layout, most significant field first:

```
opcode (6) | rd (4) | rs (4) | rt (4) | imm (14)
```

The layering, bottom to top:

1. **Encode and decode.** Turn an instruction into a word and back, with the immediate sign-extended.
2. **Machine.** Eight registers, a program counter, some flags, and a flat memory.
3. **Addressing modes.** Immediate, register, and base-plus-offset load and store.
4. **Control flow.** Conditional branches and jumps, run as a program.
5. Tests that assemble a short program by hand, run it, and check the result, plus an encode/decode round-trip.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `isa`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/isa
```

Python:

```bash
cd python
python demo.py
python -m pytest -q   # if pytest is installed
```
