---
title: How a relational database works
last_reviewed: 2026-12-16
references:
  - PostgreSQL documentation, postgresql.org/docs
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Petrov, Database Internals, O'Reilly, 2019
---

A [[relational database]] stores rows in tables and answers [[SQL]]. It is the default store for data that needs constraints, relations, and correctness: a key that must be unique, a reference that must exist, a transaction that lands whole or not at all.

:::hurry[In a hurry]
A relational database stores rows in tables and answers [[SQL]]. It is the default store for data that needs constraints, relations, and correctness: a key that must be unique, a reference that must exist, a transaction that lands whole or not at all. The [[write-ahead log]] is the spine: a change is durable the moment it is logged, not when the page is written, so a crash replays the log. Transactions wrap that in atomicity and isolation, and the [[isolation level]] is the trade: serializable is correct and slow, while a snapshot level is fast and can hide a write skew. Keep transactions short, because a long one holds locks, blocks other writers, and pins the old versions from being cleaned up. Index the columns you filter and join on, or the planner scans the whole table. Read reporting from a replica, and accept that the replica lags behind its leader.
:::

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

:::beginner[Like I'm new]
Think of a careful record keeper who writes every change into a diary before touching the official book, and who treats a set of related changes as one bundle. If the building loses power, the record keeper reads the diary and redos whatever was not yet in the book, so nothing is half-done. That is a relational database: it keeps data in neat tables, answers questions about those tables, and protects the rules.

The first idea is the diary first. A change is only safe once it is written to the diary, not when it reaches the book. A crash then replays the diary and the book catches up. That is why losing power never loses a committed change.

The second idea is the bundle. Several changes can be grouped so that either all of them happen or none do, and while the bundle is open, other people see a consistent view. How strict that view is is a real choice: the strictest is slow but never surprises, and a looser one is fast but can let two changes lean on each other in a way that a fresh look would reject.

The third idea is keeping bundles small. A bundle that stays open holds onto the rows it touched, blocks others from changing them, and keeps old versions from being cleaned up. So the record keeper wants short bundles, not long ones.

The last idea is speed of lookup. A table is scanned start to finish unless there is a sorted helper keyed on the field you search by, so you add helpers for the fields you filter and join on. And because reading for reports can be heavy, it is sent to a copy that trails behind the official book. The one idea: write the diary first, bundle related changes, keep the bundles short, and index what you look up.
:::

The write-ahead log is the spine: a change is durable the moment it is logged, not when the page is written, so a crash replays the log. Transactions wrap that in atomicity and isolation, and the [[isolation level]] is the trade: serializable is correct and slow, a snapshot level is fast and can hide a write skew. Keep transactions short, because a long one holds locks, blocks writers, and pins the vacuum. Index the columns you filter and join on, or the planner scans the table. Read reporting from a replica, and accept that the replica lags.

## Check yourself

:::check[Why is a change durable when it is logged, not when the page is written?]
The write-ahead log is flushed first, so a crash replays it. Reading reporting from a replica accepts lag, the isolation level is the trade between correctness and speed, and keeping transactions short stops locks and old versions piling up.
:::
