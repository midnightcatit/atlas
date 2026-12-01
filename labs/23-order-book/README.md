# Lab 23: market microstructure and order books

The companion code for module 23. A limit order book is two sorted lists of resting orders with a rule for who fills first. This lab builds the book and the operations that change it.

The layering, bottom to top:

1. An **order** with an id, a side, a price in ticks, a quantity, and an arrival number for time priority.
2. An **order book**: a price-level map per side, holding orders in arrival order.
3. **Add** and **cancel**, with best bid and best ask maintained as orders come and go.
4. The **spread**, **midpoint**, and **depth** at a level.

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
