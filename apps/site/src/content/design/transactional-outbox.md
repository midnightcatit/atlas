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

Publishing to the broker and writing the database as two steps is the bug: a crash between them loses the event, or sends one with no state change. The outbox makes the database the source of truth and the publish a retryable follow-up.

A change-data-capture reader can tail the outbox, or the [[write-ahead log]], instead of polling, which removes the poll latency and the extra query load.

## Check yourself

:::check[Why does the outbox make the database the source of truth?]
Publishing to the broker and writing the database as two steps loses the event or sends one with no state change. Writing the event in the same transaction and publishing from it makes the publish a retryable follow-up, tailed by [[change data capture]] rather than polled.
:::
