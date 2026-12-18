# Lab 11: systems programming in C and Rust

The companion code for module 17. A tiny allocator with a lifetime model, so the two
classic C bugs, use-after-free and double free, are things you can reproduce, catch,
and then make impossible with RAII.

The layering, bottom to top:

1. **A fixed-size arena.** It hands out numbered blocks, reclaims them on free, and
   tracks how many are live.
2. **The lifetime bugs, made explicit.** Using a freed block and freeing a block
   twice each raise a named error instead of quietly corrupting memory.
3. **RAII.** A guard ties a block to a scope, so the free runs when the scope ends,
   including when the scope ends with an error.
4. **A leak check.** A block that is never freed is visible as a live block at the
   end of the program.
5. Tests that reproduce each bug and confirm RAII frees on both the normal and the
   error path.

The point of the model is that it is the same bookkeeping C asks a programmer to do
by hand and Rust checks at compile time. The errors the tests catch are exactly the
ones the Rust program in this lab cannot express.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/own
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_lifetime as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
