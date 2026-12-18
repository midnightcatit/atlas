---
title: How a relational database works
last_reviewed: 2026-12-16
references:
  - PostgreSQL documentation, postgresql.org/docs
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Petrov, Database Internals, O'Reilly, 2019
---

A [[relational database]] stores rows in tables and answers [[SQL]]. It is the default store for data that needs constraints, relations, and correctness: a key that must be unique, a reference that must exist, a transaction that lands whole or not at all.

:::plain[In plain terms]
A relational database keeps data in tables and answers questions with SQL. It enforces rules like a unique key and runs a group of changes as one, all or nothing, which is why money lives in one.
:::

## Requirements

### Above the line

- Store rows in tables with a fixed schema.
- Answer SQL, with joins and aggregations.
- Run a group of writes as one transaction.

### Below the line

- Recover to a consistent point after a crash.
- Serve reads from replicas.
- Enforce constraints at the engine, not the app.

## Core entities

- **Table:** rows of the same shape.
- **Row:** one record, keyed by a [[primary key]].
- **Index:** a [[B-tree]] that finds rows by a column.
- **Transaction:** a group of reads and writes that commit together.
- **Log:** the write-ahead record that makes a commit durable.

## API

The interface is SQL over a connection. The engine parses it, plans an access path, and executes it against pages.

```text
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

## High-level design

1. The client sends a SQL statement.
2. The engine parses it and plans a path over the indexes.
3. It reads or writes pages through the buffer pool.
4. It writes the change to the [[write-ahead log]] before the page.
5. On commit, the log is flushed and the change is durable.
6. A replica streams the log to keep a copy.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The write-ahead log is the spine: a change is durable the moment it is logged, not when the page is written, so a crash replays the log. Transactions wrap that in atomicity and isolation, and the [[isolation level]] is the trade: serializable is correct and slow, a snapshot level is fast and can hide a write skew. Keep transactions short, because a long one holds locks, blocks writers, and pins the vacuum. Index the columns you filter and join on, or the planner scans the table. Read reporting from a replica, and accept that the replica lags.

## Check yourself

:::check[Why is a change durable when it is logged, not when the page is written?]
The write-ahead log is flushed first, so a crash replays it. Reading reporting from a replica accepts lag, the isolation level is the trade between correctness and speed, and keeping transactions short stops locks and old versions piling up.
:::
