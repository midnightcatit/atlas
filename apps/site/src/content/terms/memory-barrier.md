---
tier: working
domain: concurrency
kind: mechanism
related: [acquire, release ordering, happens-before, atomic]
last_reviewed: 2026-12-18
---

An instruction or compiler statement that stops loads and stores from being reordered across it, used to make a hand-off between threads visible in the right order.

## In plain terms

:::plain[In plain terms]
A barrier is an instruction, or a note to the compiler, that stops memory reads and writes from being reordered across it. On a processor that may reorder access for speed, it is what makes one thread's writes become visible to another in the intended order. Without it, a reader could see a new pointer before the data it points at, which is a subtle and infuriating bug.
:::

## A concrete example

A [[memory barrier]] sits between the release that publishes a buffer and the acquire that reads it. On a weak model like ARM or POWER, without the barrier the processor could move a later read ahead of the release and see a buffer that is only half written. The barrier forbids that reordering and compiles to a single fence instruction. It is cheap compared with a lock, which is why [[lock-free]] code in a hot path uses barriers instead.

## Where you meet it

You meet barriers in lock-free data structures, in the implementation of every atomic type, and in the [[memory model]] that defines which reorderings are allowed. A language gives you `memory_order_acquire` and `memory_order_release` so you seldom write a raw fence, but the fence is what those orderings mean. Getting them wrong is the classic way a program that runs fine on one chip fails on another, since x86 reorders less and hides the missing barrier.

## Related terms

- [[acquire]]
- [[release ordering]]
- [[happens-before]]
- [[atomic]]

## Used in

- [23 Lock-free data structures and the ring buffer](/low-latency/lock-free-ring-buffer)
