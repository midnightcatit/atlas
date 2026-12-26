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

:::hurry[In a hurry]
Backpressure is a slow [[consumer]] telling a fast [[producer]] to slow down, so the buffer between them cannot grow until memory runs out and the process is killed. The signal takes one of a few shapes: a bounded queue that blocks when full, a credit count the consumer grants before more work is sent, or a pull model where the consumer asks for the next item. Each makes the producer wait for room instead of pushing into a buffer with no ceiling. The distinction that matters is what happens when the buffer is full. Waiting is backpressure. Dropping the newest item and returning at once does not slow the producer, so it is [[load shedding]], a different tool. The trade-off is that a bounded buffer forces an explicit decision under pressure, which is the point: the alternative is a silent unbounded queue that makes the decision for you, and makes it badly.
:::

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


:::beginner[Like I'm new]
A fast worker can produce results faster than a slow one can handle them. If nothing is done, the results pile up in a waiting line between them, and that line grows without limit until the machine runs out of memory and the program is killed. Backpressure is the slow side telling the fast side to wait, so the pile never gets out of hand.

There are a few ways to send that signal. The simplest is a waiting line with a fixed maximum: when it is full, the producer has to wait for room. Another is a credit count, where the consumer grants permission for a set number of items and the producer stops when the credit runs out. A third is a pull model, where the consumer asks for the next item when it is ready, so the producer only works on demand.

It is worth separating this from dropping. If the consumer throws away the newest item and returns at once, the producer is never slowed, which is fine when losing work is acceptable but is a different choice. Backpressure is the case where the producer waits. Think of a checkout till with a belt of fixed length: when the belt is full the cashier stops scanning until there is space, rather than letting groceries pile up on the floor. The one idea to carry: cap the gap between fast and slow, and make the fast side wait.
:::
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

:::quiz[A consumer drops the newest item and returns at once when its buffer is full. What is that?]
+ Load shedding, because the producer is not slowed
- Backpressure, because the buffer is bounded
- A credit count, because the buffer has a limit
! Backpressure makes the producer wait. Dropping without slowing the producer is load shedding, a different tool.
:::
