---
tier: working
domain: distributed systems
kind: concept
related: [idempotency key, exactly-once, at-least-once, retry]
last_reviewed: 2026-12-18
---

An operation that has the same effect whether it runs once or several times, so a retry is safe.

## In plain terms

:::plain[In plain terms]
An operation is idempotent when running it once and running it several times leave the system in the same state. Setting a value to 100 is idempotent: do it twice and the value is still 100. Adding 10 is not: do it twice and you have added 20. Make a handler idempotent and a duplicate delivery, which any retrying network will eventually send, does no harm.
:::

## A concrete example

In [[HTTP]], a `GET`, a `DELETE` and a `PUT` are meant to be idempotent, so a client can safely retry them, while a `POST` is not and may create a second record if repeated. A message handler that says "set the order status to shipped" is safe to run twice, but "append a line to the ledger" is not. When an operation cannot be made naturally safe, a unique [[idempotency key]] carried on each request makes a repeat recognisable.

## Where you meet it

You meet idempotence wherever retries happen: HTTP clients, message queues, RPC frameworks, and any handler behind a broker that may deliver at least once. It is the property that makes a retry safe, and a common route to [[exactly-once]] effects, which are hard to guarantee in the transport but easy to enforce in the handler. The design habit is to ask, for every operation, what happens if this runs twice, and to fix the ones whose answer is "damage".

## Related terms

- [[idempotency key]]
- [[exactly-once]]
- [[at-least-once]]
- [[retry]]

## Used in

- [Design a distributed message queue](/design/distributed-message-queue)
- [Idempotency](/design/idempotency)
- [44 Distributed systems](/software/distributed-systems)
- [53 Messaging and streaming](/cloud/messaging-and-streaming)
