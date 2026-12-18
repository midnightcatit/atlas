# Lab 51: cost as a design constraint

The companion code for module 57. A small cost model that adds up the lines, finds the
egress and idle spend, ranks the waste, and answers one what-if, so the two invisible
costs become numbers you can point at.

The layering, bottom to top:

1. **A bill** of storage, egress, compute, and request lines, each a price times a
   quantity.
2. **An idle figure**: the compute cost times one minus the utilization, the capacity
   paid for and not used.
3. **A ranking** of the lines by cost, so the largest line, often egress, is not a
   surprise.
4. **A what-if** that removes the egress line, as a zero-egress store would, and shows
   the new total.
5. Tests that pin each line, the idle cost, the total, the ranking, and the waste to
   known values.

The lesson is that egress and idle are design choices, set when the architecture is
drawn, and both are invisible on a live dashboard. The bill is the first place you see
them, which is too late.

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
python3 -c "import test_cost as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
