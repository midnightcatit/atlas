# Lab 25: backtesting, execution, and risk systems

The companion code for module 25. A backtest is a rehearsal that has to be as hard as the show. This lab builds the loop and checks the properties that keep it honest.

The layering, bottom to top:

1. A **moving-average signal** that uses only past data, so it cannot see the future.
2. A **backtest loop** that charges a **fee and slippage** on every trade.
3. A **position limit** that caps how much the strategy can hold.
4. An **equity curve** and its **maximum drawdown**.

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
