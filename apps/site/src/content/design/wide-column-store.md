---
title: How a wide-column store works
last_reviewed: 2026-12-16
references:
  - Apache Cassandra documentation, cassandra.apache.org
  - Chang et al., "Bigtable: A Distributed Storage System for Structured Data", OSDI, 2006
  - Alex Petrov, Database Internals, O'Reilly, 2019
---

A [[wide-column store]] keeps rows under a partition key, and inside a partition, rows sorted by clustering columns. It is built for a write-heavy, time-ordered workload: append an event, read a range for one key, and never need a join.

:::plain[In plain terms]
A wide-column store keys rows by a partition key and sorts them inside by a timestamp or another column. It is made to take a huge write volume and read one key's range fast, not to join tables.
:::

## Requirements

### Above the line

- Accept a very high write rate.
- Read a range within one partition in order.
- Spread rows across many nodes.

### Below the line

- Replicate each partition across nodes.
- Merge writes without a read-modify-write.
- Handle a node loss with no data loss.

## Core entities

- **Partition key:** chooses the node that holds the row.
- **Clustering column:** sorts rows inside a partition.
- **Row:** the columns under one [[primary key]].
- **Memtable:** the in-memory write buffer.
- **SSTable:** an immutable, sorted file on disk.

## API

The interface is a write and a keyed read, not [[SQL]]. A query must name the partition key, or it scans every node.

```text
INSERT INTO events (device, ts, temp)
  VALUES ('d1', 1733212860, 21.4)
SELECT * FROM events
  WHERE device = 'd1' AND ts > 1733212000
```

## High-level design

1. The client writes a row with a partition key.
2. The partition key hashes to a node and a replica set.
3. The row is appended to the in-memory table.
4. When the table fills, it flushes to an immutable sorted file.
5. Background compaction merges the files; a read merges memory and files.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The data model is the design, and you choose it before the table. A partition key with low [[cardinality]] sends every write to one node, and a partition that grows without bound turns one key into a hot spot that compaction cannot save. Model the query first: a read that names the partition key reads one node, and a read that does not scans the cluster. Writes append to memory and flush to sorted files, so there is no read-modify-write, which is why the write volume is high. Replicate for durability, and cap partition size deliberately.

## Check yourself

:::check[Why does the partition key decide the model before the table?]
A low-cardinality partition key sends every write to one node, and a partition that grows without bound becomes a hot spot. Model the query first, so a read that names the partition key reads one node and one that does not scans the cluster.
:::
