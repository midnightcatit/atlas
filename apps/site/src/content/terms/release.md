---
tier: working
domain: concurrency
kind: concept
related: [acquire, memory barrier, happens-before, memory model]
last_reviewed: 2026-12-18
---

A store ordering that guarantees everything written before it is visible before the store. Pairs with acquire.

## In plain terms

:::plain[In plain terms]
Release is one half of the pair of memory orderings used when one thread hands data to another. A release store on a flag or a pointer means every write the thread did before it is visible to any thread that later observes that store. It is the tool for publishing data: fill in the object, then do a release store to a shared pointer, and a reader that sees the pointer is guaranteed to see the filled-in object too.
:::

## A concrete example

A producer builds a message in a buffer, then does a release store of a pointer to it. A consumer spins on an acquire load of that pointer. When the load returns non-null, the release and acquire pair guarantees the message bytes are visible, so the consumer reads complete data without a lock. Without the release, the pointer could be seen before the contents were written, and the consumer would read a half-built message.

## Where you meet it

You meet release in the atomic types of C++, Rust and Go, where the memory order is an explicit argument such as store(value, release), and in the assembly of [[lock-free]] queues and reference counts. It does not appear in source that uses plain mutexes, because the lock already provides the same ordering.

## Related terms

- [[acquire]]
- [[memory barrier]]
- [[happens-before]]
- [[memory model]]

## Used in

- [Lock-free data structures and the ring buffer](/low-latency/lock-free-ring-buffer)
