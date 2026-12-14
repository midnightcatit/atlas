# Lab 45: cloud networking

The companion code for module 45. A hop-latency model across a VPC, so the claim
of this module, that latency is the sum of the hops and the hops are not equal,
is something you can run and count.

The pieces:

1. **A hop.** A name and a cost in microseconds, so a path is a list of named
   costs you can read.
2. **A path.** The sum of its hops, so a placement decision is a number.
3. **The slowest hop.** The largest term, which is the one worth attacking first
   and almost never the one you would guess.
4. **A cache saving.** A hit answers at the edge and skips the origin hops, so
   the value of the edge is a difference you can compute.
5. **A path comparison.** Which of two placements is faster, by the sum of its
   hops, so the placement trade is a decision and not an opinion.
6. Tests that pin a known path to an exact total, the slowest hop to a known
   name, and a cache saving to a known value.

The point of adding the hops is that the largest is usually a distance, not a
piece of code, which is why moving the data beats tuning the service more often
than not.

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
python -c "import test_hop_latency as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
