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

:::hurry[In a hurry]
Partitioning splits the data across many nodes so the working set is not bounded by one machine, and the whole design turns on the key. The key decides where every row lands, which writes stay together, and which queries can avoid a [[fan-out]]. Each row is assigned to a shard by its key, a write goes to the shard that owns the key, and a read that names the key goes to that same shard while a read that does not must query every shard and merge. The key is the design: a key chosen by the query keeps reads local, and a key chosen by convenience often does not. The classic mistake is a timestamp under range partitioning, because a value that always increases lands every new write at the end of one range while the rest sit idle, though a hash of it still spreads the values. So choose a high-[[cardinality]] key that spreads the writes, plan the rebalance before a shard fills because moving a live shard is its own problem, and where a common query does not fit the key, keep a secondary index or a denormalised copy shaped for it and accept that it lags.
:::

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

:::beginner[Like I'm new]
Imagine one library that has grown so large no single building can hold it, so the books are split across many branches. The question is how to decide which book goes where. One rule is enough: each book is filed by its title, and the same rule tells you which branch to visit for any title. That is partitioning: split the data across machines by a key, so no machine holds it all, and the key decides where everything lives.

The first idea is that the key does two jobs at once. It places each record on a machine, and it decides which questions stay cheap. A question that names the key goes straight to one branch, quick. A question that does not must visit every branch and stitch the answers together, which is slow and grows as you add branches.

The second idea is that some keys are bad. Filing by the date a book arrived seems tidy, but new books always arrive now, so they all pile into today's branch while the rest sit empty. The fix is to scramble the date, or the key, so arrivals spread out. A key with lots of different values spreads the load; a key with only a few does not.

The third idea is growth. Eventually a branch fills and its shelf must move to a new branch, and moving a shelf that people are still using is its own hard problem. So you plan the move before the branch is full, not after. And when a common question does not match the key, you keep a small extra copy arranged for that question and accept that it trails slightly behind. The one idea: pick a key that spreads the writes and answers the common read in one place, and plan the reshuffle before it is forced.
:::

A timestamp makes a poor key under range partitioning, because a monotonically increasing value lands every new write at the end of one range while the rest sit idle; a hash of it can still spread those values. Choose a high-[[cardinality]] key that spreads the writes, and plan the rebalance before a shard fills, because moving a live shard is its own problem.

Where queries do not fit the key, keep a secondary index or a denormalised copy shaped for that query, and accept that it lags.

## Check yourself

:::check[Why is a timestamp a poor range-partition key?]
A monotonically increasing value lands every new write at the end of one range while the rest sit idle. A hash of it can still spread the values, and the rebalance should be planned before a shard fills, since moving a live shard is its own problem.
:::

:::quiz[What does partitioning a large dataset across nodes buy?]
+ Each node holds a slice, so storage and load spread across the fleet
- Every node holds a full copy, so every read is local
- It removes the need for replication
! Partitioning splits the data so no single node holds it all. Keeping copies for durability is replication, a separate concern.
:::
