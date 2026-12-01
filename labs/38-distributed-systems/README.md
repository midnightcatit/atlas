# Lab 38: distributed systems

The companion code for module 38. A Raft-style leader election and a replicated log,
so the two safety rules this module claims, that an election needs a majority and
that a write commits only on a majority, are things you can run and see fail when
the quorum is gone.

The layering, bottom to top:

1. **Nodes** with a term, a vote, a state of follower, candidate, or leader, a log,
   and a commit index.
2. **A vote rule.** A node grants one vote per term and refuses a candidate whose
   log is behind, so a committed entry is never overwritten.
3. **An election.** The candidate bumps the term, votes for itself, and wins only
   with a majority of the whole cluster.
4. **Replication.** The leader appends the entry to its log, copies it to reachable
   followers, and commits it only when a majority holds it.
5. **A partition.** Marking nodes unreachable lets you watch the minority side fail
   to commit while the majority side carries on.
6. Tests that pin an election to a known winner, a vote to a known grant, and a
   commit index to a majority.

The point of running the same write with and without a quorum is that the rule does
not change; only the reachable set does. That is what a majority is for.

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
python -c "import test_raft as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
