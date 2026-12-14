# Lab 42: the cloud model

The companion code for module 42. An availability calculator over zones and a
round-trip estimate from a distance, so the two claims of this module, that
redundancy multiplies the nines and that distance sets a floor on latency, are
things you can run and count.

The pieces:

1. **Independent availability.** Each zone is up with some probability, and the
   system is up when at least one zone is. The downtime probabilities multiply,
   which is why adding zones raises the nines so quickly.
2. **Correlated availability.** A shared failure, one power feed or one control
   plane, can take every zone at once. It is a floor the independence assumption
   hides, and it caps what redundancy buys.
3. **Downtime.** An availability turned into minutes a year, so "three nines"
   becomes "about nine hours".
4. **Round trip.** A distance turned into the speed-of-light floor in fibre, so
   the latency of a placement is a number and not a feeling.
5. Tests that pin a known availability, a known correlated figure, and a known
   distance to exact values.

The point of running both the independent and the correlated model is that the
gap between them is the value of removing shared failure. Redundancy across
zones is worth a lot, right up until the zones share something.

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
python -c "import test_availability as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
