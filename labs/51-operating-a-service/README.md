# Lab 41: operating a service

The companion code for module 51. An SLO calculator and a model of the golden
signals, so the arithmetic this module claims, that a target is a budget, and that a
burn rate decides an alert, are things you can run.

The layering, bottom to top:

1. **Availability** as a fraction, and the **error budget** as one minus the SLO
   times the requests.
2. **A burn rate** that says how fast the budget is being spent relative to a steady
   pace, where one is steady and ten is ten times the rate.
3. **Percentiles** by nearest rank, so p50 and p99 are numbers you computed.
4. **A golden-signals model** that summarizes a window into traffic, error rate,
   latency percentiles, and saturation.
5. **An alert rule** that fires on a burn rate over a threshold and stays quiet
   otherwise.
6. Tests that pin the availability to 999 of 1000, the budget to 10 of 1000, the
   burn rate to 0.4, the p99 to a known value, and the alert to fire on 2.5 and not
   on 1.0.

The point of the budget is that it turns reliability into a spend you can decide
about, rather than an absolute that blocks every change.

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
python -m pytest -q          # if pytest is installed
python -c "import test_slo as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
