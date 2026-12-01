# Lab 10: concurrency and the memory model

The companion code for module 10. A small store-buffer model that shows why a data
race is more than an unlucky interleaving, and a lock-free counter that several
threads hammer until the total proves nothing was lost.

The layering, bottom to top:

1. **The store buffer model.** A writer stages a payload write and a flag write. A
   reader can see the flag before the payload unless a release drains the buffer
   first. This is the picture in the module, made runnable.
2. **A compare-and-swap counter.** The increment retries until its swap succeeds,
   which is how a lock-free counter is built when the language has no atomic add.
3. **A sharded counter.** One slot per thread, summed only on read, so threads do
   not fight over one cache line.
4. **Threads that hammer.** Several threads increment the shared counter many times,
   and the tests assert the exact total.
5. Tests that pin the ordering model to the outcomes the module claims, so a change
   in the model that breaks the lesson is caught.

The point of running the same count through the shared counter and the sharded one
is that both are correct and only one is fast. Contention, not the instruction, is
the cost.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++ (C++20, standard library only; target `memmodel`):

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/memmodel
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_memmodel as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
