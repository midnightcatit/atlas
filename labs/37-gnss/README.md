# Lab 31: GPS, satellite, and positioning

The companion code for module 37. A trilateration solver from pseudo-ranges, so the fix
the module describes is something you ran.

The pieces, in order:

1. **The range model.** A true position and a satellite position give a distance, to
   which the clock bias is added to make a pseudo-range.
2. **The measurement.** A noiseless set of pseudo-ranges built from a known position, so
   the solver has an answer to find.
3. **The solver.** Gauss-Newton on the four unknowns: linearise around the current
   guess, solve the small four-by-four system for the correction, and repeat.
4. **The rejection.** Fewer than four satellites leaves the problem underdetermined, so
   it is refused rather than guessed.
5. Tests that pin a noiseless fix to the true position, the clock bias to the right
   offset, a noisy fix to a tolerance, and the four-satellite minimum.

The point of solving for the bias alongside the position is that a receiver cannot know
its own clock error, and the geometry is what turns a timing error into a position
error.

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
python -c "import test_gnss as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library. Everything here is
pure arithmetic, so it needs no hardware and no sky view.
