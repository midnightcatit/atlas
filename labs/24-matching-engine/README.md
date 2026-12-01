# Lab 24: matching engines and exchange protocols

The companion code for module 24. A matching engine applies one incoming order at a time against the book and produces the trades. This lab builds a price-time priority engine and checks the rules it promises.

The layering, bottom to top:

1. An **order** and a **trade**, with prices in ticks and an arrival number for time priority.
2. A **price-time priority engine**: a resting book on each side, and an incoming order that crosses it.
3. **Price priority** across levels and **time priority** within a level.
4. The **resting price rule**: a trade prints at the resting order's price, not the incoming one, and any remainder rests.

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
