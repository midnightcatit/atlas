---
title: Partitioning (sharding)
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 6
  - Amazon DynamoDB documentation, "Partition key design"
  - MongoDB documentation, "Sharding"
---

Partitioning splits the data across many nodes so the working set is not bounded by one machine. The whole design turns on the key: the key decides where every row lands, which writes stay together, and which queries can avoid a [[fan-out]].

:::plain[In plain terms]
In plain terms, [[partition|partitioning]] splits the data across machines by a key, so no single machine holds it all. The key decides where every row lands and which reads stay local.
:::

## Requirements

- Spread the data and the writes across many nodes, so no single machine holds or serves it all.
- Let a query reach one shard where it can, so a common read does not fan out to every node.
- Add nodes and rebalance without moving the whole dataset at once.

## Core entities

- **Partition key:** the field that chooses a shard for each row.
- **Shard:** one node's slice of the data.
- **Routing:** the map from a key to its shard.
- **Rebalance:** moving a slice to another node as the data grows.

## High-level design

Each row is assigned to a shard by its key. A write goes to the shard that owns the key. A read that names the key goes to the same shard; a read that does not must query every shard and merge the results.

The key is the design. A key chosen by the query keeps reads local; a key chosen by convenience often does not.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

A timestamp makes a poor key under range partitioning, because a monotonically increasing value lands every new write at the end of one range while the rest sit idle; a hash of it can still spread those values. Choose a high-[[cardinality]] key that spreads the writes, and plan the rebalance before a shard fills, because moving a live shard is its own problem.

Where queries do not fit the key, keep a secondary index or a denormalised copy shaped for that query, and accept that it lags.

## Check yourself

:::check[Why is a timestamp a poor range-partition key?]
A monotonically increasing value lands every new write at the end of one range while the rest sit idle. A hash of it can still spread the values, and the rebalance should be planned before a shard fills, since moving a live shard is its own problem.
:::
