---
tier: working
domain: distributed systems
kind: concept
related: [exactly-once, at-most-once, idempotency key, message queue]
last_reviewed: 2026-12-18
---

A delivery guarantee that a message arrives one or more times, with duplicates possible.

## In plain terms

:::plain[In plain terms]
[[At-least-once]] delivery means the system will never silently drop a message, but it may deliver one twice. If the sender does not hear an acknowledgement in time it sends again, and the first copy may simply have been slow rather than lost. The receiver therefore has to tolerate repeats. It is the usual default because losing a message is usually worse than repeating one.
:::

## A concrete example

A payment service publishes a "charge the card" message and waits for an acknowledgement. The reply is lost on the network, so after two seconds the producer sends the same message again. The receiver now sees the charge twice. With an [[idempotency key]] on each message the second copy is recognised as a repeat and ignored, so the card is charged once. The window for spotting duplicates is typically kept for a day, long enough to cover every retry.

## Where you meet it

You meet at-least-once in message brokers: Kafka, RabbitMQ and Amazon SQS all deliver at least once by default, and a webhook that retries a failed call behaves the same way. The guarantee sits on a spectrum. [[at-most-once|At-most-once]] may lose a message but never repeats it, [[exactly-once]] promises each message once but costs more, and at-least-once is the one you get unless you pay for the others.

## Related terms

- [[exactly-once]]
- [[at-most-once]]
- [[idempotency key]]
- [[message queue]]

## Used in

- [Exactly-once delivery](/design/exactly-once)
- [44 Distributed systems](/software/distributed-systems)
- [53 Messaging and streaming](/cloud/messaging-and-streaming)
