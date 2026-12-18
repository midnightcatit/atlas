---
tier: working
domain: distributed systems
kind: mechanism
related: [message queue, retry, backpressure, idempotent]
last_reviewed: 2026-12-18
---

A side queue for messages a consumer could not process, kept out of the way so one bad message does not block the rest.

## In plain terms

:::plain[In plain terms]
A [[dead letter queue]] is a side queue for messages a consumer could not handle. Rather than retrying the same bad message forever and blocking everything behind it, the consumer gives up after a few tries and sets it aside. The main queue keeps moving, and the set-aside messages wait in one place for a person to look at them.
:::

## A concrete example

A consumer tries a message, fails, and retries with a small backoff. After three failed attempts the message is treated as a poison message and moved to the dead letter queue, and an alarm fires. The main queue never stalls on it, so the other million messages still flow. Once the bug is fixed, the messages can be replayed from the side queue and processed again, this time correctly.

## Where you meet it

You meet dead letter queues in Amazon SQS, RabbitMQ, Kafka and Azure Service Bus, each of which can route a message to one after a set number of failures. They are the safety valve that keeps a [[message queue]] healthy when one message is malformed or one record is corrupt. Watching the size of the side queue is itself a signal: a growing one means something is failing and needs to be seen, not silently retried.

## Related terms

- [[message queue]]
- [[retry]]
- [[backpressure]]
- [[idempotent]]

## Used in

- [Dead letter queue](/design/dead-letter-queue)
- [Design a job scheduler](/design/job-scheduler)
- [Design a notification service](/design/notification-service)
- [53 Messaging and streaming](/cloud/messaging-and-streaming)
