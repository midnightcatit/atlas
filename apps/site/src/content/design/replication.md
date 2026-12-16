---
title: Replication
last_reviewed: 2026-12-16
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - PostgreSQL documentation, "High Availability, Load Balancing, and Replication"
---

Replication keeps a copy of the data on more than one node. It is the first thing you add when one machine cannot serve the reads, or when losing that machine would lose the data. Almost every hard question about it is really one question: what is a stale copy allowed to show.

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

Synchronous replication to every follower stalls the write on the slowest one. Wait for a majority instead: one slow follower then cannot stop the write, and a read quorum still overlaps the last write. The cost is that a follower lags, so route reads that must be current back to the leader, and treat failover as the moment the lagged writes can be lost.

Watch the failure case where the leader is paused, not dead. A heartbeat timeout promotes a follower while the old leader still thinks it leads, and now two nodes accept writes.
