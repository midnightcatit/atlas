---
title: How a message queue works
last_reviewed: 2026-12-16
references:
  - Amazon SQS developer guide, docs.aws.amazon.com
  - RabbitMQ documentation, rabbitmq.com
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

A [[message queue]] is a buffer between a producer and a consumer. The producer sends a message and returns; a worker pulls it later and processes it. That decoupling smooths a burst, adds a retry, and lets the two sides scale and fail apart.

:::hurry[In a hurry]
A message queue sits between a producer and a worker. The producer drops a message and returns at once, and a worker pulls it later, so the two sides never have to be up or fast at the same time. One message goes to one worker, which is what separates a queue from a log where many readers share the same stream. The queue hides a delivered message for a visibility timeout, so if the worker crashes before it acknowledges, the message is handed out again; a receipt handle names the in-flight copy so the ack deletes the right one. This is [[at-least-once]] delivery, so a handler must be idempotent: a crash after the effect but before the ack brings the message back, and the repeat has to be harmless. Size the timeout above the worst-case handler time, or one slow run produces a duplicate. The queue is bounded, so when it is full it pushes back or sheds load instead of growing without limit. A message that fails on every attempt goes to the [[dead letter queue|dead-letter queue]], and that queue is alerted on, because a poison message cycling forever is an outage hiding in a queue that looks healthy.
:::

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

:::beginner[Like I'm new]
Think of a shop counter with an inbox tray. A customer drops an order slip in the tray and leaves at once; they do not wait for the kitchen. A cook takes one slip when free, cooks the dish, and only then throws the slip away. The tray is a message queue, and it does one job: hold work until someone is ready, so the person taking the order and the person doing the work never have to move at the same pace.

The neat part is what happens when a cook drops the slip. The tray never hands one slip to two cooks, and it does not mark the job done just because a cook picked it up. When a cook takes a slip, the tray sets it aside for a while, out of sight, and waits. If the cook finishes and throws the slip in the bin, the job is done. If the cook vanishes, the timer runs out, the slip comes back, and another cook takes it. That is why the same order can be cooked twice, and why the kitchen has to be able to cook a dish it already cooked without harm.

The rest is housekeeping. The tray has a limit, so if it fills up the shop stops taking orders or turns some away instead of letting the pile grow forever. And a slip no cook can ever finish, a bad order, gets moved to a separate box so it stops clogging the tray, with someone watching that box. The one idea: a queue decouples the two sides, and it promises the work gets done at least once, never only once, so the work must be safe to repeat.
:::

The queue pushes failure to the edges. Delivery is at-least-once, so a handler must be idempotent: a crash after the effect but before the ack means the message comes back. Size the visibility timeout above the worst-case handler time, or a slow run produces a duplicate. Bound the queue and backpressure or shed when it is full, rather than growing without limit. Send a message that fails on every attempt to the dead-letter queue, and alert on it, because a poison message that cycles is an outage that hides in a healthy-looking queue.

## Check yourself

:::check[Why must a message handler be idempotent?]
Delivery is at-least-once, so a crash after the effect but before the ack means the message comes back. [[Idempotency]] makes the repeat safe, the visibility timeout is sized above the worst-case handler time, and a poison message goes to the [[dead letter queue]].
:::
