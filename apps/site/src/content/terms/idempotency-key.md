---
tier: working
domain: distributed systems
kind: concept
related: [idempotent, exactly-once, at-least-once, message queue]
last_reviewed: 2026-12-18
---

A unique value carried with a message and stored with its effect, so a redelivery is recognised as a repeat and changes nothing.

## In plain terms

:::plain[In plain terms]
An [[idempotency key]] is a unique value carried with a request and stored alongside the effect it caused. When the same request arrives again, the server finds the key it already recorded and answers the same way without doing the work a second time. It is how a retry, which may be a duplicate of a request that actually succeeded, is stopped from applying twice.
:::

## A concrete example

A client charges a card with the key "order-123-charge-1". The network drops the reply, so the client retries with the same key. The payment service has already stored that key and the charge it produced, so it returns the original result and does not charge again. The key is usually a random identifier, and the record of it is kept long enough to cover every retry, often a day. Without the key, the second request would look like a new charge.

## Where you meet it

You meet [[idempotency]] keys in payment and order APIs, where a retry must not double-charge, and in message processing, where a broker may deliver a message more than once. The key is the small piece of state that turns an operation that would otherwise be unsafe to repeat into one that is [[idempotent]] and safe. It is a common way to build [[exactly-once]] behaviour on top of [[at-least-once]] delivery, and it lives wherever a network can lose a reply.

## Related terms

- [[idempotent]]
- [[exactly-once]]
- [[at-least-once]]
- [[message queue]]

## Used in

- [Design a digital wallet](/design/digital-wallet)
- [53 Messaging and streaming](/cloud/messaging-and-streaming)
