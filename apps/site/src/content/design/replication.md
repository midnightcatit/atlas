---
title: Replication
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - PostgreSQL documentation, "High Availability, Load Balancing, and Replication"
---

Replication keeps a copy of the data on more than one node. It is the first thing you add when one machine cannot serve the reads, or when losing that machine would lose the data. Almost every hard question about it is really one question: what is a stale copy allowed to show.

:::plain[In plain terms]
In plain terms, [[replication]] keeps more than one copy of the data. A [[leader]] takes the writes and its [[follower|followers]] copy them, so a lost machine does not lose the data and reads can spread.
:::

## Requirements

- Keep the data on more than one node, so one lost machine is not a lost dataset.
- Serve reads from more than one copy, so read throughput is not capped by one server.
- Survive the loss of the node that takes the writes, and pick a new one.

## Core entities

- **Leader:** the one node per partition that takes every write.
- **Follower:** a node that copies the leader's writes in order.
- **Replication stream:** the ordered changes the leader sends to each follower.
- **Log position:** how far a follower has caught up, which is its lag.

## High-level design

A write reaches the leader, the leader applies it and appends it to its log, and each follower copies the log in the same order. A read can go to the leader, which is current, or to a follower, which is behind by its lag.

The design question is who a read is allowed to hit, and how many copies a write must reach before the client is told it succeeded.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Synchronous replication to every follower stalls the write on the slowest one. Wait for a majority instead: with three replicas, one slow follower cannot stop the write, and a read quorum still overlaps the last write. With only two replicas a majority is both, so tolerating a slow follower needs at least three.

The cost is that a follower lags, so route reads that must be current to the leader, and have the leader confirm it still holds authority before serving them. Failover must preserve every committed write.

Watch the paused leader: a heartbeat timeout promotes a follower while the old leader still thinks it leads, and now two nodes accept writes.

## Check yourself

:::check[Why does synchronous replication wait for a majority rather than every follower?]
Waiting on every follower stalls the write on the slowest one. With three replicas a majority tolerates one slow follower and a read quorum still overlaps the last write, though a follower still lags, so reads that must be current go to the leader.
:::
