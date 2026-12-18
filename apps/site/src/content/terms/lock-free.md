---
tier: deep
domain: concurrency
kind: concept
related: [atomic, compare-and-swap, data-race, memory-barrier]
references:
  - Maurice Herlihy and Nir Shavit, The Art of Multiprocessor Programming
  - Anthony Williams, C++ Concurrency in Action
last_reviewed: 2026-12-18
---

A data structure that stays correct without locking, using atomic operations so threads never block each other.

## In plain terms

:::plain[In plain terms]
A [[lock-free]] data structure lets many threads use it at once without waiting for each other. Instead of one thread taking a lock and making the others queue, each thread makes its change with atomic operations, and if two threads collide, one simply retries. The guarantee is that at least one thread always makes progress, even if others are slow or paused. No thread can hold up the rest by being descheduled at the wrong moment, which is exactly what a lock allows.
:::

## The idea, more precisely

Lock-free means no thread can block another's progress: the system as a whole always advances, even if individual threads may retry. The usual building block is [[compare-and-swap]] in a loop: read a value, compute the new one, and swap it in only if nothing changed in between, retrying if it did. A stronger property is wait-free, where every thread finishes in a bounded number of steps; a weaker one is obstruction-free. Lock-freedom matters most when a thread can be paused at any point, by a scheduler or a [[page fault]], because a paused thread holding a lock stalls everyone, while a paused lock-free thread stalls no one. The price is complexity and reclamation.

## A concrete example

A single-producer single-consumer [[ring buffer]] is a lock-free queue with one writer and one reader. The producer advances a write index with a release store, the consumer reads a value and advances a read index with an acquire load, and no lock is taken; each side checks the other's index to see if there is room or data. Throughput is one item per operation, with no contention beyond two cache lines. The LMAX [[Disruptor]] is this design scaled up, a pre-allocated ring with sequence counters and memory barriers instead of locks.

## Where you meet it

You meet lock-free structures in the kernel, where the ring buffers between a network driver and the stack are lock-free, and in user-space libraries such as `kfifo`, the C++ `boost` queue family, and the LMAX Disruptor on the JVM. Reference counting and hazard pointers are the reclamation schemes that make them safe. Message-passing systems use lock-free queues to move work between threads, and latency-sensitive trading systems use single-producer single-consumer rings on the hot path.

## What people get wrong

Lock-free is not the same as [[atomic]], and it is not automatically faster. It is a progress guarantee, not a speed guarantee; an uncontended lock is often faster than a lock-free structure, and a badly written one with [[false sharing]] can be slower than a mutex. People also assume lock-free means wait-free, when a thread can still retry an unbounded number of times. Many lock-free queues are lock-free only for one producer and consumer.

## The first principle

Lock-free structures exist because a lock couples the timing of every thread to the slowest one. If a thread is paused while holding a lock, everyone waits, and a scheduler, a page fault or a [[garbage collection]] pause can make that wait long and unpredictable. Lock-free design removes the held resource, so no thread's delay can stop another's progress, at the cost of retries and much harder reasoning. Progress must be guaranteed by the algorithm, not by cooperation.

## Related terms

- [[atomic]]
- [[compare-and-swap]]
- [[data race]]
- [[memory barrier]]

## Used in

- [Lock-free data structures](/low-latency/lock-free-ring-buffer)
- [Concurrency and the memory model](/systems/concurrency-and-memory-model)
