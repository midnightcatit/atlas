---
title: Partitioning (sharding)
last_reviewed: 2026-12-26
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 6
  - Amazon DynamoDB documentation, "Partition key design"
  - MongoDB documentation, "Sharding"
---

Partitioning splits the data across many nodes so the working set is not bounded by one machine. The concept, hash against key range and why the key decides where every row lands, is one page, [distributed systems](/software/distributed-systems). This page is the applied design: the parts, the requirements, and how to choose the key and when to rebalance.

:::hurry[In a hurry]
[[partition|Partitioning]] splits the data across many nodes by a key, so no single machine holds it all. The concept, hashing against key ranges and why the key decides where every row lands, lives in [distributed systems](/software/distributed-systems); this page is the design you build on it. The parts are a partition key that chooses a shard, the shard itself, the routing from key to shard, and the rebalance that moves a slice when the data grows. The requirements are three: spread the data and the writes, keep a common read on one shard, and add nodes without moving the whole dataset at once. The design turns on the key, because it is chosen before the data arrives and painful to change after, and it decides which questions stay cheap: a read that names the key lands on one shard, and a read that does not must visit every shard and merge, which is a [[fan-out]]. How to pick a key that spreads the writes and when to plan the rebalance is the rule, and it is in the home module. What is applied here is the part list, the requirements, and the query that decides the key.
:::

:::plain[In plain terms]
[[partition|Partitioning]] splits the data across machines by a key, so no single machine holds it all, and the key decides where every row lands and which reads stay local. The concept is in [distributed systems](/software/distributed-systems); this page is the applied design on top of it.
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

The key is the design. A key chosen by the query keeps reads local; a key chosen by convenience often does not. How to choose one, and when to rebalance, is in [distributed systems](/software/distributed-systems).

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Imagine one library that has grown so large no single building can hold it, so the books are split across many branches. That is partitioning: split the data across machines by a key, so no machine holds it all. The general idea, the key and the shard, is in [distributed systems](/software/distributed-systems). This page is the design on top of it.

The parts are these. A partition key chooses a branch for each book. Each shard is one branch's slice. The routing is the rule that turns a key into a branch. The rebalance moves a slice to another branch as the collection grows. The requirements are three: spread the data and the writes, keep a common question on one branch, and add branches without moving the whole collection at once.

The design turns on the key, and the key is chosen before the data arrives, which is why it is a design decision and not a detail you change later. A key that matches the common question keeps you on one branch. A key picked for convenience does the opposite, and the classic trap is one that does not spread the values, so a whole shelf takes the arrivals while the rest sit empty. A key with many different values spreads them out. When a common question does not match the key, you keep a small extra copy arranged for it and accept that it trails.

How to choose the key and when to plan the rebalance, the rules, are in the home module. The one idea here: the key places every row and decides which questions stay cheap.
:::

Each row goes to a shard by its key, a write to the shard that owns it, and a read that names the key to that same shard. The rules for the key, spreading the writes and planning the rebalance before a shard fills, are in [distributed systems](/software/distributed-systems).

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
