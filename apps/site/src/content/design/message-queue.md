---
title: How a message queue works
last_reviewed: 2026-12-16
references:
  - Amazon SQS developer guide, docs.aws.amazon.com
  - RabbitMQ documentation, rabbitmq.com
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

A [[message queue]] is a buffer between a producer and a consumer. The producer sends a message and returns; a worker pulls it later and processes it. That decoupling smooths a burst, adds a retry, and lets the two sides scale and fail apart.

:::plain[In plain terms]
A queue holds messages until a worker is free, so the sender never waits. One message goes to one worker, which is different from a log where many readers share the stream.
:::

## Requirements

### Above the line

- Hand a message to a worker without the producer waiting.
- Deliver [[at-least-once]], and let a failed message be retried.
- Park a message that keeps failing so it stops blocking the queue.

### Below the line

- Hide a delivered message until the worker acknowledges it.
- Bound the queue and shed load when it is full.
- Keep order where the sender needs it, and accept no order where it does not.

## Core entities

- **Message:** the payload plus its attributes.
- **Queue:** the ordered buffer that holds messages.
- **Visibility timeout:** the window a delivered message stays hidden.
- **Ack:** the worker's signal that a message is done.
- **Dead-letter queue:** where messages that keep failing go.

## API

A producer sends, a worker receives and acknowledges. The queue does not push code; it stores bytes and tracks delivery.

```text
SendMessage      queue, body      # producer
ReceiveMessage   queue            # worker, hides it
DeleteMessage    receipt          # ack
ChangeVisibility receipt, 60s     # still working
```

A receipt handle names the in-flight message, so the ack deletes the right one.

## High-level design

1. The producer sends a message; the queue stores it and returns.
2. A worker pulls one message; the queue hides it for a visibility timeout.
3. The worker processes and sends an ack; the queue deletes it.
4. If the worker fails, the timeout expires and the message is delivered again.
5. After several failures the message goes to the dead-letter queue.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The queue pushes failure to the edges. Delivery is at-least-once, so a handler must be idempotent: a crash after the effect but before the ack means the message comes back. Size the visibility timeout above the worst-case handler time, or a slow run produces a duplicate. Bound the queue and backpressure or shed when it is full, rather than growing without limit. Send a message that fails on every attempt to the dead-letter queue, and alert on it, because a poison message that cycles is an outage that hides in a healthy-looking queue.

## Check yourself

:::check[Why must a message handler be idempotent?]
Delivery is at-least-once, so a crash after the effect but before the ack means the message comes back. [[Idempotency]] makes the repeat safe, the visibility timeout is sized above the worst-case handler time, and a poison message goes to the [[dead letter queue]].
:::
