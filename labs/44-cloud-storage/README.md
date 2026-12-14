# Lab 44: storage, object, block, file

The companion code for module 44. A durability and tier-cost model, so the two
claims of this module, that redundancy multiplies the nines and that the
cheapest tier is set by the read frequency, are things you can run and count.

The pieces:

1. **Durability from redundancy.** Independent copies multiply the loss
   probability down, so the nines add. Eleven nines is a number you can derive
   from a per-copy loss rate and a copy count.
2. **A tier.** A storage price a gigabyte a year, a retrieval price a read, and a
   minimum storage duration. A hot tier is mostly storage and no retrieval fee;
   an archive tier is the reverse.
3. **Annual cost.** Storage plus retrieval, for a given read frequency, so the two
   terms stay separate and the cheapest tier is computed rather than guessed.
4. **The minimum duration trap.** Deleting early bills the full minimum, so a
   short stay in a cold tier can cost more than a long one.
5. Tests that pin a durability, a loss probability, a tier cost, a tier choice,
   and an early-delete cost to exact values.

The point of computing the cheapest tier is that it moves with the access
pattern, and the access pattern is a fact about the workload, not a preference.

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
python -c "import test_storage as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
