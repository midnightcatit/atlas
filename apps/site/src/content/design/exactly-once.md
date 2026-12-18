---
title: Exactly-once delivery
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 11
  - Apache Kafka documentation, "Transactions"
  - Tyler Akidau et al., "The Dataflow Model", 2015
---

[[Exactly-once]] means each message takes effect one time, no matter how often it is delivered or processed. Delivery is [[at-least-once]], so the guarantee does not come from the broker. It comes from the consumer, which must make its work safe to repeat.

:::plain[In plain terms]
In plain terms, [[exactly-once]] means each message takes effect one time. Most brokers give [[at-least-once]], so the consumer has to make the repeat safe.
:::

## Requirements

- Apply each message's effect once, even across a redelivery or a crash.
- Not lose the effect when the consumer restarts mid-processing.
- Hold the guarantee even when the effect leaves the broker.

## Core entities

- **Message id:** what the consumer dedupes on.
- **Offset:** how far the consumer has read.
- **Transaction:** the unit that commits the offset and the state together.
- **Checkpoint:** the point a stream resumes from.

## High-level design

The consumer reads a message, applies the effect, and commits the offset. If it crashes before the commit, the message is redelivered. To avoid a double effect, the consumer dedupes on the message id and commits the offset in the same transaction as the state change.

Then a replay either sees the state already applied and skips, or commits both together.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

It is tempting to believe the broker alone gives exactly-once, but the moment the effect leaves the broker (an email, a payment) that guarantee is gone. Make the external effect idempotent and keyed, or it will fire twice.

Within one system, store the message id in the same transaction as the state change and the offset, and check it before applying the effect. A relay that publishes the same event twice at two offsets then finds the id already stored and skips the second copy.

## Check yourself

:::check[Why does the broker alone not give exactly-once?]
The moment the effect leaves the broker, an email or a payment, the guarantee is gone. The effect has to be idempotent and keyed, or it will fire twice, and within one system the message id is stored in the same transaction as the state change and the offset.
:::
