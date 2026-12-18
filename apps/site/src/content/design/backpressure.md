---
title: Backpressure
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 11
  - Reactive Streams, reactive-streams.org
  - Apache Kafka documentation, "Consumer configuration"
---

Backpressure is the consumer telling the producer to slow down, so a fast producer does not overflow a slow consumer. Without it, the buffer between them grows until memory runs out and the process is killed.

:::plain[In plain terms]
In plain terms, [[backpressure]] lets a slow [[consumer]] tell a fast [[producer]] to slow down, instead of buffering without limit.
:::

## Requirements

- Signal the producer when the consumer cannot keep up.
- Bound the buffer, so it cannot grow without limit.
- Decide what to do when the buffer is full.

## Core entities

- **Bounded queue:** a buffer with a fixed maximum size.
- **Credit:** how many more items the consumer will accept.
- **Pull model:** the consumer asks for the next item.

## High-level design

The signal can be a bounded queue that blocks when full, a credit count the consumer grants the producer, or a pull model where the consumer asks for work. Each makes the producer wait for room instead of pushing into an unbounded buffer.

Dropping when full is different: it returns at once and does not slow the producer, so it is [[load shedding]], not backpressure. Backpressure is the case where the producer waits.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Buffering everything and never signalling is the trap: the queue grows, memory climbs, and the process is killed by the out-of-memory killer, losing everything buffered. Bound the queue.

When the buffer is full, decide explicitly: block the producer, drop the newest, or shed the least important. A silent unbounded buffer makes that decision for you, and it decides badly.

## Check yourself

:::check[Why must a queue be bounded rather than buffered without limit?]
An unbounded buffer grows until memory runs out and the out-of-memory killer takes the process, losing everything buffered. A bound forces an explicit choice under pressure: block the producer, drop the newest, or shed the least important.
:::
