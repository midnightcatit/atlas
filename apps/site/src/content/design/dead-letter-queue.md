---
title: Dead letter queue
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Amazon SQS documentation, "Using dead-letter queues"
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Chris Richardson, "Idempotent consumer", microservices.io
---

A [[dead letter queue]] parks messages that fail processing repeatedly, so they do not block the healthy ones and can be inspected. Without it, one poison message holds up its partition forever.

:::plain[In plain terms]
In plain terms, a [[dead letter queue]] holds messages that keep failing, so a poison message does not block the healthy ones.
:::

## Requirements

- Stop a message that keeps failing from blocking the healthy path.
- Keep the failed message, with its error, for inspection.
- Allow the message to be fixed and replayed.

## Core entities

- **Attempt count:** how many times a message has been tried.
- **Redrive limit:** the count after which a message is moved aside.
- **Dead letter queue:** the queue the failed messages land in.

## High-level design

A consumer reads a message and tries to process it. On failure it records the error, in a correlated log line or a failure record, and does not acknowledge, so the message is redelivered. After the redrive limit, the broker moves it to the dead letter queue, and the consumer moves on to the next message.

An operator or a job reads the dead letter queue and its recorded errors, fixes the cause, and replays the messages.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Retrying forever is the trap: a single malformed message fails every attempt and, with no redrive limit, blocks its partition so the whole stream stalls behind it. Set the limit, and alert when the dead letter queue is not empty, because a silent dead letter queue is a growing pile of unprocessed work.

Make replay idempotent, because a message may have partially succeeded before it failed.

## Check yourself

:::check[Why does a message queue need a redrive limit and an alert on the dead letter queue?]
Retrying forever lets one malformed message block its partition and stall the whole stream. A limit moves it aside, an alert stops the dead letter queue being a silent growing pile, and replay must be idempotent because a message may have partly succeeded.
:::
