# Lab 43: compute, VMs, containers, serverless

The companion code for module 43. A cold-start versus idle-cost model, so the
claim of this module, that the three compute shapes are three points on one
line between idle cost and per-use cost, is something you can run and count.

The pieces:

1. **A shape.** An idle cost a month and a cost per request. A virtual machine is
   all idle and no per-request term; a function is the reverse; a container sits
   between with a small idle floor.
2. **Monthly cost.** Idle plus per-request, for a given request count, so the two
   terms stay separate and you can see which dominates.
3. **A crossover.** The request count where two shapes cost the same, solved from
   the two cost lines, which is the number that decides the shape for a workload.
4. **A cold-start model.** An arrival rate and a keep-alive window give the
   fraction of requests that arrive after the warm copy is gone, and so the
   average latency, which depends on the traffic pattern and not just the
   platform.
5. Tests that pin a known monthly cost, two known crossovers, and a known cold
   fraction to exact values.

The point of the crossover is that it moves with the workload, not with taste.
A service that is busy all day wants the flat line; a service that is quiet most
of the night wants the line through the origin.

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
python -c "import test_compute_cost as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
