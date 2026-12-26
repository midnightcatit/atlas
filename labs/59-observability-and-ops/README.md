# Lab 49: observability and operations

The companion code for module 59. A golden-signals model with an SLO and a
multi-window burn-rate alert, so the arithmetic the module claims, that a target is a
budget and that a burn rate decides an alert, are things you can run.

The layering, bottom to top:

1. **A window of requests**, each a latency and a pass or fail, summarized into the
   four golden signals: traffic, error rate, latency percentiles, and saturation.
2. **A percentile** by nearest rank, so p50 and p99 are numbers you computed.
3. **An SLO** and an **error budget** from good and total requests.
4. **A burn rate** that says how fast the budget is being spent relative to pace.
5. **A multi-window alert** that fires only when a short and a long window both burn
   above the threshold, so a brief spike that clears does not page anyone.
6. Tests that pin the availability, the budget, the percentiles, the burn rate, and
   the alert to known values.

The lesson is that an alert is only as good as the signal it fires on, and a
multi-window rule is how you keep the pager quiet enough to be trusted.

## Run it

Rust:

```bash
cd rust
cargo test
```

Python:

```bash
cd python
python3 demo.py
python3 -m pytest -q          # if pytest is installed
python3 -c "import test_signals as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
