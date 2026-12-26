# Lab 54: the abstraction stack

The companion code for module 64. A layered cost model: each layer hides something below it and charges rent when you cross it, so you can add up what a request pays as it moves up the stack.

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
