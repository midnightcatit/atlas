---
title: How a key-value store works
last_reviewed: 2026-12-16
references:
  - Amazon DynamoDB documentation, docs.aws.amazon.com
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[key-value store]] maps a key to an opaque value and nothing else. No schema, no joins, no query language: you put a value under a key and get it back. That simplicity is what lets it shard across hundreds of nodes and answer in under a millisecond.

:::hurry[In a hurry]
A key-value store maps a key to an opaque value with no schema and no joins, which is what makes it the simplest store to shard: a key goes to one node and the value comes back, often in under a millisecond. It shards by key, by range or a hash, and replicates each shard, so capacity and read throughput scale and a lost node is not a lost slice. Consistency is a dial: a [[quorum]] read and write give strong consistency at higher latency, while a single-node read is fast but can be stale. The failure modes are three. A hot key lands on one node whatever the hash. A partition that loses its quorum refuses writes to stay consistent. And a delete-heavy workload leaves tombstones that slow reads until compaction. The trade-off is that every relation and every index the database would give you is now the application's problem.
:::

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


:::beginner[Like I'm new]
A key-value store is the simplest kind of database: it keeps pairs, a name and a value, and when you ask for a name it gives you back the value. There is no structure to the value from the store's point of view and no way to join pairs together, which sounds limiting but is exactly what makes it fast and easy to spread across many machines.

Because each pair stands alone, the store can put each one on a machine chosen by its name, so the work is spread evenly and the store grows by adding machines. Each machine's pairs are copied to another so a lost machine is not lost data. Reading a value is then a single lookup on one machine, which is why these stores answer in well under a millisecond and sit in front of slower databases on busy paths.

The dial that matters is how many machines must agree before a read or a write counts. Insisting on several makes the answer reliably current but slower; trusting one machine is fast but can return a slightly old value. Three things go wrong. One very popular name still lands on one machine and can overload it. If a group of machines loses contact with the rest, it stops accepting writes rather than risk disagreeing. And heavy deleting leaves behind markers that slow reads until they are cleaned up. Think of a coat check with many windows: each ticket points to one window and lookups are quick, but everyone wanting the same coat is still one window. The one idea to carry: pairs spread by name, a dial for how fresh a read must be, and a watch for the popular name.
:::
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
