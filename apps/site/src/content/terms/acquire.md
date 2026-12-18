---
tier: working
domain: concurrency
kind: concept
related: [release ordering, memory barrier, happens-before, atomic]
references:
  - Hans-J. Boehm and Sarita Adve, "Foundations of the C++ Concurrency Memory Model", 2008
last_reviewed: 2026-12-18
---

A load ordering that guarantees everything written before a matching release is visible after this load. Pairs with release.

## In plain terms

:::plain[In plain terms]
An acquire load is a read that also acts as a door. Anything another thread wrote before it ran the matching release becomes visible to this thread once the acquire has run. It is how one thread hands data to another without a lock: the writer fills a buffer, then releases; the reader acquires, then reads the buffer, and is guaranteed to see the filled-in bytes rather than a half-written mix.
:::

## A concrete example

A [[ring buffer]] has a producer and a consumer. The producer writes a message into a slot, then does a release store to the tail index. The consumer does an acquire load of the tail, sees the new value, and then reads the slot. Without the acquire and release pair, a weaker chip like ARM or POWER could let the consumer observe the new index before the message bytes, reading stale or torn data. The pair forces the order and compiles to a single instruction with no lock.

## Where you meet it

You meet acquire when you use an [[atomic]] with `memory_order_acquire` in C or C++, `Ordering::Acquire` in Rust, or a `volatile` read in Java paired with a write. [[Lock-free]] queues, reference counts, and the publication of a shared config pointer all rest on it. The cost is small on x86, which orders loads anyway, and larger on chips that need a [[memory barrier]] to enforce the ordering the reader asked for.

## Related terms

- [[release ordering]]
- [[memory barrier]]
- [[happens-before]]
- [[atomic]]

## Used in

- [23 Lock-free data structures and the ring buffer](/low-latency/lock-free-ring-buffer)
