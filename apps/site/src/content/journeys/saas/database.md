---
title: The database
last_reviewed: 2026-12-01
references:
  - Kleppmann, Designing Data-Intensive Applications
  - PostgreSQL documentation, on indexes and MVCC
---

The database is the system of record. Everything the cache holds is a copy, and everything the app believes is true is, in the end, a row here. It is the one component you cannot lose, and it is the one most likely to be the bottleneck, because a disk-backed store is a hundred times slower than the cache in front of it.

:::plain[In plain terms]
The database is where the real data lives, on a disk, so it survives a crash. It is slower than the cache but it is the truth. The art of using one is keeping the number of times you touch it low, and keeping each touch cheap with the right index.
:::

## The model

A [[relational database]] stores rows in tables, and it enforces a schema. The two things that make it fast are the **index** and the transaction:

- An **index** is a sorted structure (usually a [[B-tree]]) that turns a scan of a million rows into a lookup of a few.
- A **transaction** groups writes so they all happen or none do, which is what makes a transfer between two accounts safe.

The cost is on writes: every index is another structure to update, which is why a table with ten indexes has slow inserts.

## The API

Your app talks in [[SQL]], and the interesting keys are the ones you lean on:

```sql
SELECT * FROM campaigns WHERE account_id = $1 ORDER BY created_at DESC LIMIT 50;
INSERT INTO campaigns (id, account_id, name) VALUES ($1, $2, $3);
UPDATE campaigns SET name = $1 WHERE id = $2;
```

The first query is fast only if there is an index on `account_id, created_at`. Without it, the database reads every row. This is the single most common performance bug in a web app.

## Scaling reads and writes

- **Read replicas.** Copies that follow the primary and serve reads. They lag, so a read-your-own-write needs the primary or a sticky session.
- **Partitioning.** Split rows across machines by key, the same sharding idea as the cache.
- **The read-write split.** Send writes to the primary and reads to replicas, which is why a cache is so valuable: it takes load off both.

A separate **warehouse** handles analytics, so a heavy report does not slow the app.

## Failure modes

- **A missing index** turns a page view into a table scan, and the whole site slows.
- **A long transaction** holds locks and blocks writers behind it.
- **Lost writes under concurrency** come from a bad read-modify-write; the fix is a transaction or an atomic update, not a retry.
- **Replica lag** shows stale data right after a write, which is why the app often reads its own writes from the primary.

## Where the time goes

A point lookup on an index is a handful of pages, a few milliseconds on the journey. A table scan is tens of milliseconds to seconds. The database is the heaviest bar in the SaaS journey, and index choice is the lever. Underneath it is module 12's cache and module 14's disk, and the buffer pool is just a cache you do not control.
