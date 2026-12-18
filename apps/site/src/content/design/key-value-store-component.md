---
title: How a key-value store works
last_reviewed: 2026-12-16
references:
  - Amazon DynamoDB documentation, docs.aws.amazon.com
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[key-value store]] maps a key to an opaque value and nothing else. No schema, no joins, no query language: you put a value under a key and get it back. That simplicity is what lets it shard across hundreds of nodes and answer in under a millisecond.

:::plain[In plain terms]
Put a value under a name and get it back later, fast. There is no table, no join, and no rule about what the value looks like, which is what makes it easy to spread across many machines.
:::

## Requirements

### Above the line

- Map a key to a value with low latency.
- Scale horizontally by adding nodes.
- Answer a read from one node.

### Below the line

- Replicate each key range.
- Tune consistency against latency.
- Survive a node loss without losing a range.

## Core entities

- **Key:** the name a value is stored under.
- **Value:** opaque bytes, up to some size cap.
- **Partition:** a range of keys on one node.
- **Replica:** a copy of a partition.
- **Quorum:** the number of replicas that must answer.

## API

The interface is small: get, put, delete, and a scan within a range. There is no query language.

```text
GET    user:42          -> value or not found
PUT    user:42 <bytes>
DELETE user:42
SCAN   user:            -> keys in order
```

## High-level design

1. The client sends a get or put with a key.
2. The key is hashed to a partition and one node.
3. That node reads or writes its local store.
4. The node replicates the write to its peers.
5. A read may go to one replica or wait for a quorum, by the consistency setting.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The key is the whole design, because it decides the partition and the node. Hash it, or range it, and pick a key with spread, because one hot key lands on one node whatever the hash. Replicate each partition, and set the read and write quorums to the consistency you need: a fast single-node read can be stale, and a quorum read is strongly consistent and slower. Know the store's limit on value size, and delete the tombstone it leaves, or compaction slows every read.

## Check yourself

:::check[Why does the read and write quorum setting matter?]
It sets the consistency. A fast single-node read can be stale, and a quorum read is strongly consistent and slower. The key's hash also decides the partition and the node, so one hot key lands on one node whatever the hash.
:::
