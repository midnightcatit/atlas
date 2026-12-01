# Lab 05: pipelines and hazards

The companion code for module 05. A five-stage pipeline that runs a small
instruction list and reports cycles and CPI, with a switch for operand
forwarding, next to a two-bit branch predictor checked against a known pattern.

The five stages, in order:

```
IF -> ID -> EX -> MEM -> WB
```

The layering, bottom to top:

1. **The instruction and the pipeline.** IF, ID, EX, MEM, WB, one issue per
   cycle, with a stall that freezes the front and pushes a bubble into execute.
2. **Hazards and forwarding.** A data hazard is a consumer reading a register a
   producer has not written yet. With forwarding an arithmetic result routes
   straight from execute, so it never stalls; a load result is only ready after
   memory, so a load-use pair stalls one cycle even with forwarding. Without
   forwarding, a consumer waits until the producer reaches write-back.
3. **The branch predictor.** The two-bit saturating counter as a four-state
   machine, next to a one-bit last-outcome predictor.
4. **CPI comparison.** With and without forwarding, and with a perfect predictor
   against the real one.
5. Tests that pin the cycle counts, the stall counts, and the miss count.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `pipeline`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/pipeline
```

Python:

```bash
cd python
python demo.py
python -c "import test_pipeline as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]; print('all tests passed')"
```

The numbers a run reports:

- five independent instructions: 9 cycles, CPI 1.80, no stalls,
- the dependency chain with forwarding: 10 cycles, one stall, CPI 2.00,
- the same chain without forwarding: 17 cycles, eight stalls, CPI 3.40,
- the two-bit predictor misses 9 of 32 on a taken-taken-taken-not-taken loop
  against the one-bit predictor's 16.

The stall counts and the branch penalty are the model's, not a chip's. The
lesson is the shape: forwarding removes the wait for ordinary arithmetic and
leaves the load-use case, and hysteresis in the counter halves the misses on a
loop-closing branch.
