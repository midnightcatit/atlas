---
tier: working
domain: distributed systems
kind: concept
related: [at-least-once, idempotent, idempotency key, message queue]
last_reviewed: 2026-12-18
---

An effect that happens once and only once. Often built as [[at-least-once]] delivery plus an idempotent handler.

## In plain terms

:::plain[In plain terms]
Doing something once and only once means the effect lands a single time, never twice, even when the machinery underneath retries or duplicates messages. It is hard to guarantee end to end, so it is usually built in two parts: the transport delivers at least once, and the handler is written so that a repeated message does not repeat the effect. The second part is what actually makes "once" true.
:::

## A concrete example

A payment is sent as a message that carries a unique [[idempotency key]]. The broker may deliver it twice, but the payment service records each key it has already applied and ignores the second copy, so the card is charged once. Getting to [[exactly-once]] this way is standard: the delivery is at least once, the handler is [[idempotent]], and the two together behave as if each message arrived exactly once.

## Where you meet it

You meet exactly-once in payment systems, in event processing where double-counting a click would skew results, and in brokers that advertise it, such as Kafka transactions or a [[stream processor]] with exactly-once mode. It is the property people most often want and most often overestimate, because it is easy to claim and hard to prove. The honest version is almost always at-least-once delivery plus a handler that can safely see the same message twice.

## Related terms

- [[at-least-once]]
- [[idempotent]]
- [[idempotency key]]
- [[message queue]]

## Used in

- [Design an ad click aggregator](/design/ad-click-aggregator)
- [Exactly-once delivery](/design/exactly-once)
- [44 Distributed systems](/software/distributed-systems)
