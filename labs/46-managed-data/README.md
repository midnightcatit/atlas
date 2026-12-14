# Lab 46: managed data stores

The companion code for module 46. A store-selection decision function, so the
claim of this module, that the store is chosen by the query shape and not by
taste, is something you can run and check.

The pieces:

1. **A query shape.** By key, by range, by join, by scan, by free text, named as
   a feature would describe them.
2. **A store profile.** The cost in microseconds each family answers each shape
   for, and a shape it does not list is one it cannot answer.
3. **A chooser.** The cheapest store that can answer the shape, so the family is
   a computed answer and a shape no store can answer is a signal to add one.
4. **A mixed workload.** A store per shape, and the distinct count is how many
   families the workload actually needs, which is why one store does not fit all.
5. Tests that pin a known shape to a known store and a mixed workload to a known
   set of choices.

The point of computing the choice is that the shape is a fact about the feature.
A product page that looks up by id, searches the catalog, and sums last quarter
is three shapes, and one store is slow at two of them no matter how it is tuned.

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
python -c "import test_store_choice as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
