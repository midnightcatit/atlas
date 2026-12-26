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

:::hurry[In a hurry]
A [[dead letter queue]] parks messages that fail processing repeatedly, so they do not block the healthy path and can be inspected. A message that fails on a bad payload will fail the same way every time, so retrying it forever blocks its partition and everything behind it. The control is a redrive limit: count the attempts, set a maximum, and after that move the message aside with its error. From there an operator or a job can inspect it, fix it, and replay it. The failure that bites is a poison message with no limit, which stalls the whole stream behind it. Two habits make it work: alert on a non-empty dead letter queue, because one nobody watches is a silent pile of unprocessed work, and make replay idempotent, since a message may have partly succeeded before it failed and a second attempt can run those parts again. The trade-off is a place to hold work that is neither done nor lost, plus the habit of draining it.
:::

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


:::beginner[Like I'm new]
Sometimes a message cannot be processed, and it is not a passing problem. The data in it is malformed, or it refers to something that does not exist, and every attempt to handle it fails in exactly the same way. If the system simply keeps trying, that one message blocks everything behind it, and the healthy messages never get their turn.

A dead letter queue is a separate holding area for these messages. The system counts how many times it has tried each one, and after a set number of failures it stops retrying and moves the message aside, along with the error it produced. The healthy messages keep flowing, and the bad one is set down where a person or a repair job can look at it, understand what went wrong, fix it, and send it back through.

Two habits make this safe. Someone has to watch the holding area, because a pile of messages nobody looks at is just work quietly piling up, so the system raises an alarm when the area is not empty. And sending a message back through has to be safe to repeat, because a failed attempt may have already done part of the work before it broke. Think of a mail room that sets aside the letters it cannot deliver in a tray marked problem mail, instead of letting one bad address hold up the whole day's post. The one idea to carry: after a few tries, set the bad message aside, watch the tray, and make the retry safe to repeat.
:::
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

:::quiz[What is a dead-letter queue for?]
+ Holding messages that keep failing, so one bad message does not block its partition forever
- Storing every message for replay
- Speeding up the main queue
! A redrive limit moves a poison message aside to the dead-letter queue, which needs an alert and idempotent replay.
:::
