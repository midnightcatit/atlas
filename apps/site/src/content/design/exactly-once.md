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

:::hurry[In a hurry]
[[Exactly-once]] means each message changes the state once, no matter how many times it is delivered or processed. A broker that never loses a message delivers it at least once, because an acknowledgement can be lost after the work is done, so the guarantee is not a broker setting but the consumer making its own work safe to repeat. The mechanism is to key the effect and commit the record together: store the message id with the state change and the offset in one transaction, then check the id before applying, so a replay sees the work already done and skips. The failure that bites is a side effect outside that transaction, an email or a payment, which the broker cannot make exactly-once, so that side effect must be idempotent and keyed on its own. The trade-off is bookkeeping and a bounded dedupe window, sized to the longest redelivery, since a message older than the window can still double.
:::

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


:::beginner[Like I'm new]
Exactly-once means a message takes effect one time, no matter how many times it is sent or handled. It sounds like something a message system should just do, but the reason it does not is simple: when a message is delivered and the reply confirming it is lost, the sender has to send it again, and the receiver cannot tell the second copy from a new message. So the honest promise is at least once, which may mean twice.

The way to get exactly-once is to make the receiver's work safe to repeat. Each message carries a unique name, and the receiver records that name together with the change it made, both written in a single step. Before doing the work, it checks whether that name has been seen; if it has, it skips. So a repeat delivery is noticed and does nothing. The one rule is that the record of the change and the note that the message was handled must be saved together, or a crash in between leaves them out of step.

The limit is anything that leaves the system. A message that sends an email or moves money touches something the message system cannot control, so the system cannot promise exactly-once for it; that outside step has to carry its own unique name so a repeat does not send the email or charge the card twice. Think of a form stamped with a reference number: a clerk checks the number against a list before acting, so a form that arrives twice is processed only once. The one idea to carry: name every message, record the change and the name together, and make anything outside the system safe to repeat.
:::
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

:::quiz[What makes an effect safe to deliver exactly once?]
+ The effect is idempotent and keyed, so a repeat delivery does not change the outcome
- The broker guarantees it will not redeliver
- The consumer acknowledges before processing
! Once the effect leaves the broker, only an idempotent, keyed effect keeps a redelivery from doubling it.
:::
