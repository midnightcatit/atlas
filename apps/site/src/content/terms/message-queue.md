---
tier: working
domain: distributed systems
related: [dead letter queue, idempotent, backpressure, pub/sub]
last_reviewed: 2026-12-18
---

A buffer that holds work for later, so a producer can hand off a job without waiting for the consumer. Kafka and SQS are examples.

## In plain terms

:::plain[In plain terms]
A [[message queue]] is a buffer that holds work for later. A producer hands off a job and moves on without waiting for it to be done; a consumer takes items from the queue at its own pace. The queue absorbs the difference between how fast work arrives and how fast it is processed, so a sudden burst does not force the producer to slow down.
:::

## A concrete example

A web request that needs to send an email enqueues a job in under a millisecond and returns to the user straight away. A worker process reads the queue and sends the email a moment later. When traffic spikes to ten thousand jobs a second the queue grows, and when the spike passes the workers drain it. A log-based queue like Kafka keeps the messages for days, so a consumer that falls behind can catch up, and a [[dead letter queue]] catches the ones that never succeed.

## Where you meet it

You meet message queues in almost every large system that does work asynchronously: sending mail, processing images, running payments, and streaming events. Kafka, Amazon SQS and RabbitMQ are common examples, and the same shape appears as an [[event bus]]. They let services be decoupled, since the producer does not need to know who consumes or how fast, and they need a consumer that is [[idempotent]] if delivery may repeat. The trade is that work becomes eventually rather than immediately done.

## Related terms

- [[dead letter queue]]
- [[idempotent]]
- [[backpressure]]
- [[pub/sub]]

## Used in

- [Design a chat service](/design/chat)
- [Design a live streaming service](/design/live-streaming)
- [Design a news feed](/design/news-feed)
- [Design a payment system](/design/payment-system)
- [Design a price tracker](/design/price-tracking)
- [Design an online judge](/design/online-judge)
- [B2B SaaS: a click in a web app](/journeys/saas)
- [B2B SaaS: a click in a web app: App server](/journeys/saas/app-server)
- [B2B SaaS: a click in a web app: Redis cache](/journeys/saas/redis-cache)
