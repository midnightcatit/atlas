---
title: How change data capture works
last_reviewed: 2026-12-16
references:
  - Debezium documentation, debezium.io
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

[[Change data capture]] turns the log a database already writes into a stream of change events. A connector tails that log in commit order and publishes each insert, update, and delete, so a [[search index]] or a cache updates from the event instead of a second write in the application.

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
