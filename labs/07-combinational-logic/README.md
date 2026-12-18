# Lab 01: boolean algebra and combinational logic

The companion code for module 07. Same rule as module 06: build each layer yourself, and let the tests, not your memory, tell you it is right.

The layering, bottom to top:

1. **Truth tables** and the sum of products they imply.
2. A **decoder** and an **n-input multiplexer**.
3. A function built two ways, as gates and as a **lookup table** wired to a mux, checked to agree.
4. A **Quine-McCluskey minimiser**, checked against the truth table for every three-input function.
5. **Don't-cares**, shown to shrink a cover without ever covering a row that must stay 0.

The last two are the point. Minimisation is the algebra of this module, and the exhaustive check is how you know the algebra is right.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `combinational_logic`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/combinational_logic
```

Python:

```bash
cd python
python demo.py       # prints truth tables, the SOP, and the minimised form
python -m pytest -q  # if pytest is installed
```
