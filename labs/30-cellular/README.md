# Lab 30: Cellular

The companion code for module 30. A handover and round trip model, so the machinery that
dominates cellular latency is something you ran.

The pieces, in order:

1. **Propagation.** Distance turned into microseconds from the speed of light, which
   shows how little of the budget distance actually is.
2. **The round trip budget.** Device, scheduling, radio processing, transport, and core
   summed into the figure an application sees.
3. **Two budgets.** An LTE-like one with a one millisecond slot and a 5G-like one with
   a shorter slot, so the effect of the frame structure is a number.
4. **The handover interruption.** Measurement, signalling, reconfiguration, and random
   access summed into the gap a session survives.
5. Tests that pin the propagation arithmetic, the round trip to its terms, the handover
   to a plausible range, and the shorter slot to a lower round trip.

The point of the two budgets is that the same physics and the same distance give a
different round trip, because the delay is in the machinery and the machinery changed.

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
python -c "import test_cellular as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. Everything here is
pure arithmetic, so it needs no radio.
