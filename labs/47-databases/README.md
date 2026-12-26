# Lab 37: databases and data modeling

The companion code for module 47. A tiny query engine over rows, with a sequential
scan and a sorted index, so the two things this module claims, that an index turns a
full read into a handful of probes, and that the plan chooses between them, are
things you can run and count.

The layering, bottom to top:

1. **A table.** Rows with an id, a name, and a number to filter on.
2. **A sequential scan.** Read every row, keep the matches, count one comparison
   per row. This is the cost the absence of an index pays.
3. **A sorted index.** The row offsets in key order. An equality lookup binary
   searches to the first match and walks the equal keys, counting every comparison.
4. **A planner rule.** Choose the index when the estimate is a small fraction of the
   table, otherwise scan, so the same query can run two ways.
5. Tests that pin the matches to rows worked out by hand and the index to the same
   answer as the scan, and show the index spending fewer comparisons on a large table.

The point of running the same query both ways is that the answer never changes and
the cost does. That gap is why a database keeps indexes, and why reading the plan
tells you more than reading the query.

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
python -c "import test_engine as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
