# Lab 21: probability and stochastic processes

The companion code for module 21. A price is a draw from a distribution you never see. This lab builds the simulation pieces and checks each one against a value it can be compared with.

The layering, bottom to top:

1. A **seeded random generator**, so a run is reproducible.
2. A **Box-Muller** transform, turning uniform draws into standard normal ones, checked against a mean of 0 and a variance of 1.
3. A **random walk**, with the spread checked to grow like the square root of the step count.
4. **Geometric Brownian motion**, with the mean terminal price checked against `S0 * exp(mu t)`.
5. A **Monte Carlo** price of a European call, checked against the Black-Scholes value.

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
