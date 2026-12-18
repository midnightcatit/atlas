# Lab 50: reliability and disaster recovery

The companion code for module 56. An RPO and RTO model over a failover strategy, so
the two numbers this module is about are ones you compute and vary, not two words in a
document.

The layering, bottom to top:

1. **An RPO** as the age of the newest recoverable copy: the smaller of the backup
   interval and the replication lag, so a synchronous replica gives zero and a nightly
   backup gives up to a day.
2. **An RTO** as the sum of the detect, failover, and redirect times, so the parts
   people forget show up in the total.
3. **Series availability** (multiply, a chain is as weak as its links) and **parallel
   availability** (redundancy, all must fail), side by side.
4. **Annual downtime** from an availability target, so 99.9 percent becomes about
   eight hours and forty-six minutes.
5. Tests that pin each number, and a strategy comparison that ranks a few options by
   RPO and RTO.

The lesson is that "highly available" is a figure, and a restore you have not timed is
a wish.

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
python3 -c "import test_dr as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
