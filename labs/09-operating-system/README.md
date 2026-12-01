# Lab 09: the operating system

The companion code for module 09. A tiny round-robin scheduler over one core and a
syscall-cost model, so the two things this module claims, that the quantum sets the
interruption granularity and that crossing the kernel boundary costs real time, are
things you can run and count.

The layering, bottom to top:

1. **A task table.** Each task has an id, how much work it has left, and a state of
   ready, blocked, or done.
2. **Round-robin.** The next ready task takes the quantum, works for at most its
   remaining time, and returns to the end of the line. A blocked task is skipped,
   which is how one task waiting on the kernel lets the others run.
3. **The syscall cost model.** A call charges an entry and an exit. A call that
   blocks charges a switch on top. A loop that never crosses pays neither.
4. **A workload.** A fixed number of iterations, run with and without crossings, so
   the slowdown is a ratio a test can pin.
5. Tests that pin a known schedule to an exact order of slices and a known workload
   to an exact cycle count.

The point of running the same task set at several quanta is that the order changes
while the work does not. A small quantum interleaves every unit; a quantum large
enough to cover a task runs it to completion before the next. That is the knob
between responsiveness and switching cost.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `scheduler`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/scheduler
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_scheduler as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
