---
tier: working
domain: concurrency
kind: concept
related: [ring buffer, load shedding, queue, timeout]
last_reviewed: 2026-12-18
---

Slowing or refusing a producer when the consumer cannot keep up, so an unbounded queue never grows until memory runs out.

## In plain terms

:::plain[In plain terms]
Backpressure is how a fast producer is told to slow down when the consumer falls behind. Without it the items pile up in a queue that grows until the machine runs out of memory and dies. With it, the consumer signals how much it can take, and the producer waits, drops work, or fails fast, so the failure stays small and visible instead of becoming a crash.
:::

## A concrete example

A [[ring buffer]] of 1,024 slots sits between a network reader and a writer. If the writer pauses, the reader fills all 1,024 slots; the next read finds the buffer full and must choose: block the reader, drop the oldest message, or return an error the caller can retry. [[TCP]] does the same thing in the network itself, using a receive window that tells the sender how many unacknowledged bytes it may keep in flight, shrinking the window to zero when the reader stalls.

## Where you meet it

You meet backpressure in TCP flow control, in Kafka consumer groups lagging behind a topic, and in reactive-stream libraries where a subscriber asks for a fixed number of items at a time. A server under load may [[load shedding|shed load]] instead, rejecting new work to protect the requests already in flight. Every streaming pipeline needs one of these answers; the only wrong one is to queue without a limit.

## Related terms

- [[ring buffer]]
- [[load shedding]]
- [[queue]]
- [[timeout]]

## Used in

- [Backpressure](/design/backpressure)
- [23 Lock-free data structures and the ring buffer](/low-latency/lock-free-ring-buffer)
- [53 Messaging and streaming](/cloud/messaging-and-streaming)
