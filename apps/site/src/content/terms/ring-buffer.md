---
tier: working
domain: concurrency
related: [spsc, lock-free, producer, consumer]
last_reviewed: 2026-12-18
---

A fixed circular queue of slots, often used to pass data between two threads with no locks.

## In plain terms

:::plain[In plain terms]
A [[ring buffer]] is a queue of fixed size whose ends wrap around: when the writer reaches the last slot it starts again at the first. Two indices, one for reads and one for writes, mark the position. Because the size is fixed and the indices only move forward and wrap, a single producer and a single consumer can share it without a lock, each owning one index.
:::

## A concrete example

A ring of 1,024 slots passes network packets from a receiver thread to a processing thread. The producer writes a packet into the next free slot and advances the write index; the consumer reads at the read index and advances it. If the producer catches up to the consumer the buffer is full and it must drop or wait. With a power-of-two size, wrapping is a bitmask, index & 1023, one instruction instead of a division.

## Where you meet it

You meet ring buffers in audio and networking drivers, in the LMAX [[Disruptor]] for low-latency trading, in Linux's io_uring and [[perf|perf]] buffers, and in log libraries such as log4j2. They also sit inside [[lock-free]] queues and metrics collectors that aggregate over a fixed window.

## Related terms

- [[spsc]]
- [[lock-free]]
- [[producer]]
- [[consumer]]

## Used in

- [Quant: a tick, end to end](/journeys/quant)
- [Quant: a tick, end to end: Feed handler](/journeys/quant/feed-handler)
- [Lock-free data structures and the ring buffer](/low-latency/lock-free-ring-buffer)
- [The trading path](/low-latency/trading-path)
