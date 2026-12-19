---
title: How change data capture works
last_reviewed: 2026-12-16
references:
  - Debezium documentation, debezium.io
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

[[Change data capture]] turns the log a database already writes into a stream of change events. A connector tails that log in commit order and publishes each insert, update, and delete, so a [[search index]] or a cache updates from the event instead of a second write in the application.

:::hurry[In a hurry]
Change data capture reads the log a database already writes for durability and turns each change into an event, so a downstream store updates from the event instead of a second write the application has to keep in sync. The database records every change in a [[write-ahead log]] before applying it, so the log is ordered and durable, and a connector tails it in commit order and publishes an insert, an update, or a delete. It is the reliable half of the transactional [[outbox]]. The hard parts are three. A new consumer needs a consistent snapshot and then the stream from that point, or it misses every write in between. A delete arrives as a tombstone, not as a missing event, so the consumer can tell a delete from a row it never saw. And a replication slot holds the source log open for the connector, so one that stops advancing fills the source disk until writes fail.
:::

:::plain[In plain terms]
The database already records every change so it can recover from a crash. Change data capture reads that record and turns each change into an event other systems can follow, so nothing has to be written twice.
:::

## Requirements

### Above the line

- Turn each committed change into an event.
- Preserve commit order.
- Keep derived stores in sync without a dual write.

### Below the line

- Start a new consumer from a consistent snapshot.
- Survive a schema change without breaking.
- Let a consumer replay from a past point.

## Core entities

- **Change event:** one insert, update, or delete.
- **Log:** the database's ordered [[write-ahead log]].
- **Connector:** the process that tails the log.
- **Snapshot:** the initial consistent copy of the table.
- **Tombstone:** the event that marks a delete.

## API

A consumer subscribes to the change stream; it does not query the database.

```text
table: orders
op:    insert | update | delete
key:   42
after: { id: 42, total: 1200, status: paid }
ts:    2026-12-16T06:48:00Z
```

Each event carries the before and after image, so a consumer can apply it without reading the source.

## High-level design


:::beginner[Like I'm new]
When one system holds the main copy of some data and another holds a copy for a different purpose, the two can drift apart. The obvious fix, having the application write to both, fails the moment one write succeeds and the other does not. Change data capture avoids that by making the second copy follow the first, using a record the database already keeps.

Every database writes down each change before it applies it, so that it can recover after a crash. That record, the log, is already ordered and already durable. A connector reads it and republishes each change as a small event: a row was inserted, a row was updated, a row was deleted. A search index, a cache, or a reporting store listens for those events and applies them, so it tracks the main copy without the application ever writing twice.

Three things make it tricky. A new follower needs a picture of the data as it is now, plus every change after that moment, or it misses the changes in between. A deletion comes through as a marker, not as silence, so the follower can tell a real delete from a row it simply never saw. And the database holds its log open for a connector that falls behind, which is safe until the log fills the disk and the database cannot write. Think of a clerk who keeps a running diary of every change to a ledger, and another office that copies the diary entries as they are written instead of being handed each change by hand. The one idea to carry: follow the existing log, and never write twice.
:::
1. The application writes a row to the database.
2. The database logs the change, then applies it.
3. A connector tails the log and publishes one event per change.
4. Consumers apply the events to a search index, a cache, or a warehouse.
5. A new consumer takes a snapshot, then follows the stream from that point.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The database's own log is the design: it is already durable and in commit order, so the connector adds no new failure point to the write path. A consumer that needs a full view takes a consistent snapshot and then follows the stream from that position, or it misses the writes in between. Carry schema history, so a column added to the table does not break the connector. Watch the replication slot: it holds the log open, so a consumer that stops advancing fills the source disk. And read a delete as a tombstone, not a missing event.

## Check yourself

:::check[Why does a new consumer take a snapshot and then follow the log from that position?]
Following only the stream would miss the writes before it started. The snapshot plus the log position gives a full and consistent view with no gap, and the connector carries schema history so an added column does not break it.
:::
