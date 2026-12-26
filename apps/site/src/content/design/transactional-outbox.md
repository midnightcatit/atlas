---
title: Transactional outbox
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Chris Richardson, "Transactional outbox", microservices.io
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 11
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
---

The [[outbox]] pattern writes a state change and the event to publish in one local transaction, then publishes the event from the outbox. It closes the gap where a service writes its database and then crashes before telling anyone.

:::hurry[In a hurry]
The [[outbox]] pattern writes a state change and the event to publish in one local transaction, then publishes the event from the outbox. It closes the gap where a service writes its database and then crashes before telling anyone. Publishing to the broker and writing the database as two separate steps is the bug: a crash between them loses the event, or sends one with no matching state change. The outbox makes the database the source of truth and the publish a retryable follow-up, because the event is stored before it is published, so a crash between the two loses nothing. The relay that publishes is [[at-least-once]], so a consumer dedupes on the event id rather than assuming each event arrives once. A [[change data capture]] reader can tail the outbox, or the [[write-ahead log]], instead of polling, which removes the poll latency and the extra query load on the store.
:::

:::plain[In plain terms]
In plain terms, the [[outbox]] pattern writes the state change and the event to send in one local transaction, then publishes the event, so neither is lost.
:::

## Requirements

- Change the state and record the event to send, atomically.
- Publish the event even if the process crashes after the state change.
- Not publish an event for a state change that did not happen.

## Core entities

- **Outbox table:** rows that hold events waiting to be published.
- **Relay:** the job that reads unpublished rows and publishes them.
- **Event id:** what a consumer dedupes on, because the relay may publish twice.

## High-level design

The service writes the business rows and the event row in one database transaction. A relay then reads the unpublished rows, publishes them to the broker, and marks them sent. Because the event is stored before it is published, a crash between the two loses nothing.

The relay is [[at-least-once]], so a consumer dedupes on the event id.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a shop that must both update its order book and mail a note to the kitchen, without ever doing one and forgetting the other. It cannot keep two separate rules, because a power cut between them would leave the book changed and the note unsent, or a note sent for an order that never happened. So the shop writes the change and a reminder to send the note into the same record, in one stroke. Later, a helper reads the reminders and mails them out. That is the outbox pattern.

The first idea is why the two-write approach fails. If the system changes its data and then, as a separate step, tells the world, a crash in between is a silent disaster: the data moved and nobody was told, or a message goes out with no data to match it. Neither step can be trusted to follow the other on its own.

The second idea is storing the intent before acting on it. The change and the message are written together as one action, so there is no gap for a crash to slip into. The message is now just a row waiting to be sent, and it cannot be forgotten because it sits in the same place as the truth.

The third idea is sending later and being safe about it. A helper reads the unsent messages and sends them one by one, marking each as sent. If it crashes and sends one twice, that is fine, because the message carries an id and the receiver ignores a repeat. The sending is at-least-once, and the safety comes from the receiver, not from hoping each message goes out exactly once.

The last idea is how the helper finds the messages. It can poll the record again and again, or it can read the change stream the database already produces, which is quicker and lighter. The one idea: write the change and its message together, send from that record, and let the receiver shrug off a repeat.
:::

Publishing to the broker and writing the database as two steps is the bug: a crash between them loses the event, or sends one with no state change. The outbox makes the database the source of truth and the publish a retryable follow-up.

A change-data-capture reader can tail the outbox, or the [[write-ahead log]], instead of polling, which removes the poll latency and the extra query load.

## Check yourself

:::check[Why does the outbox make the database the source of truth?]
Publishing to the broker and writing the database as two steps loses the event or sends one with no state change. Writing the event in the same transaction and publishing from it makes the publish a retryable follow-up, tailed by [[change data capture]] rather than polled.
:::

:::quiz[What does the outbox pattern write in one transaction?]
+ The state change and the event row, so the event cannot be lost or sent without the change
- The event to the broker and the state change
- Only the event, with the state change later
! Writing the event in the same transaction as the state change makes the publish a retryable follow-up, not a second step that can fail alone.
:::
