# Lab 28: WiFi and 802.11

The companion code for module 28. A CSMA/CA backoff simulator, so the contention the
module draws is something you ran and counted.

The pieces, in order:

1. **A station's backoff.** Pick a random slot in the contention window, which is how
   a station decides how long to wait before it transmits.
2. **A contention round.** The smallest backoff wins; if two or more stations pick it,
   they collide.
3. **Exponential backoff.** Double the window on a collision, reset it on a clean win,
   so a crowded channel spreads its retries out.
4. **A collision rate** over many frames, run at different station counts and window
   sizes so the effect of contention is a number.
5. Tests that pin a single station to no collisions, a fixed seed to a repeatable
   result, every slot to the window, and the rate to rise with load.

The point of the fixed seed is that a simulation without one reports a different number
every run, which is useless for a test. The generator here is deliberately small; what
matters is that it repeats.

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
python -c "import test_wifi as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. Everything here is
pure simulation, so it needs no radio.
