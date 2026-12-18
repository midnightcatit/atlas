---
tier: deep
domain: concurrency
kind: concept
related: [lock-free, compare-and-swap, data-race, memory-barrier]
references:
  - Maurice Herlihy and Nir Shavit, The Art of Multiprocessor Programming
  - Anthony Williams, C++ Concurrency in Action
last_reviewed: 2026-12-18
---

An operation that completes as one indivisible step, so no other thread can see it half done.

## In plain terms

:::plain[In plain terms]
An atomic operation is one that cannot be interrupted. If two threads both add one to the same counter, an ordinary read-modify-write can lose an update, because both read the old value before either writes. An atomic add does the whole read, add and write as one step, so one thread's update can never fall in the middle of another's. From any other thread's view, the operation either has not happened or is completely done, never something in between.
:::

## The idea, more precisely

Atomicity means no observer sees a partial result. Hardware provides it through instructions that lock the memory bus or the [[cache line]] for the duration of a read-modify-write, such as a locked add or a [[compare-and-swap]]. The C, C++ and Rust memory models let you choose an ordering for each atomic: relaxed, which guarantees only the indivisibility, acquire and release, which also order other memory operations, and sequentially consistent, which makes all threads agree on one global order. The indivisibility alone is not enough to build correct data structures; the ordering is what makes a value published by one thread visible to another in the right order.

## A concrete example

A shared counter incremented by eight threads, one million times each, should end at eight million. With a plain `x++`, the compiler emits a load, an add and a store, and two threads can interleave so that one update is lost, giving a number less than eight million, often by a wide margin. Replace it with an atomic fetch-and-add and the count is exactly eight million every time. The atomic version is slower per operation, on the order of 20 to 100 cycles for the locked instruction and its coherence traffic, but it is correct.

## Where you meet it

You meet atomics in the [[reference count]] of every shared smart pointer, in the sequence counters of a [[lock-free]] queue, and in any language's atomic types: `std::atomic` in C++, `AtomicInteger` in Java, the `atomic` package in Go, `AtomicUsize` in Rust. Databases and storage engines use atomic operations to update metadata without a lock. Operating systems use them for per-CPU counters and for lock-free reads of configuration. A `fetch_add` in a hot path is the hardware's atomics doing a lock's work.

## What people get wrong

Atomic is not the same as [[lock-free]], and not the same as thread-safe. An atomic operation is indivisible, but a sequence of atomic operations is not atomic as a whole, so two atomics in a row can still interleave. People also assume atomics make sharing free, when a contended atomic costs coherence traffic and can be far slower than a per-thread design. And an atomic does not fix a [[data race]] unless every access is atomic.

## The first principle

Atomic operations exist because concurrency needs a foundation that does not itself depend on concurrency. If every synchronization primitive were built from ordinary reads and writes, no correct primitive could ever be built, because [[interleaving]] would always be possible. So the hardware offers a small set of indivisible operations, and everything else, locks, queues, reference counts, is built on top of them. A concurrent system needs at least one primitive the hardware guarantees cannot be split.

## Related terms

- [[lock-free]]
- [[compare-and-swap]]
- [[data race]]
- [[memory barrier]]

## Used in

- [Concurrency and the memory model](/systems/concurrency-and-memory-model)
- [Lock-free data structures](/low-latency/lock-free-ring-buffer)
- [The operating system](/systems/operating-system)
