---
title: How a wide-column store works
last_reviewed: 2026-12-16
references:
  - Apache Cassandra documentation, cassandra.apache.org
  - Chang et al., "Bigtable: A Distributed Storage System for Structured Data", OSDI, 2006
  - Alex Petrov, Database Internals, O'Reilly, 2019
---

A [[wide-column store]] keeps rows under a partition key, and inside a partition, rows sorted by clustering columns. It is built for a write-heavy, time-ordered workload: append an event, read a range for one key, and never need a join.

:::hurry[In a hurry]
A wide-column store keeps rows under a partition key, and inside a partition, rows sorted by clustering columns. It is built for a write-heavy, time-ordered workload: append an event, read a range for one key, and never need a join. The data model is the design, and you choose it before the table. A partition key with low [[cardinality]] sends every write to one node, and a partition that grows without bound turns one key into a hot spot that compaction cannot save. So model the query first: a read that names the partition key reads one node, and a read that does not scans the whole cluster. Writes append to memory and flush to immutable sorted files, so there is no read-modify-write, which is why the write volume can be so high. Replicate each partition for durability, and cap the partition size deliberately, or one key grows until it is its own outage.
:::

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

:::beginner[Like I'm new]
Think of a filing cabinet where every folder is labelled with a key, and inside each folder the pages are kept in date order. To add a page you drop it at the back; you never shuffle what is already filed. To read one key's recent pages, you open that folder and read in order, which is fast. That is a wide-column store: it takes writes by the bucketful and reads one key's range quickly, and it never joins folders together.

The first idea is that the label on the folder decides which drawer, and therefore which cabinet, holds it. That label is the one real design choice. If it has only a few possible values, almost every write lands in the same drawer and that drawer becomes the slow one while the others sit idle. So the label is chosen to spread the writes.

The second idea is not to read before writing. Most databases read the old value, change it, and write it back, which is slow under heavy load. This one just appends: new pages go on top, and the newest wins. That is why it can take an enormous write rate.

The third idea is what happens as the pile grows. Fresh writes sit in memory, and when memory fills they are written out as sorted pages, and a background job tidies the overlapping piles. A read checks the memory and the sorted piles and merges the newest.

The last idea is the way it fails: one folder that grows without limit. If a single key keeps getting pages and they are never split, that one key becomes a hot, heavy folder, and no amount of tidying fixes it. So the design caps how big a folder may grow, and models the read before picking the key. The one idea: pick a key that spreads the writes, append instead of read-modify-write, and never let one key grow without bound.
:::

The data model is the design, and you choose it before the table. A partition key with low [[cardinality]] sends every write to one node, and a partition that grows without bound turns one key into a hot spot that compaction cannot save. Model the query first: a read that names the partition key reads one node, and a read that does not scans the cluster. Writes append to memory and flush to sorted files, so there is no read-modify-write, which is why the write volume is high. Replicate for durability, and cap partition size deliberately.

## Check yourself

:::check[Why does the partition key decide the model before the table?]
A low-cardinality partition key sends every write to one node, and a partition that grows without bound becomes a hot spot. Model the query first, so a read that names the partition key reads one node and one that does not scans the cluster.
:::
