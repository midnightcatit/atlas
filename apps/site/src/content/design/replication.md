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

:::hurry[In a hurry]
Replication keeps a copy of the data on more than one node. It is the first thing you add when one machine cannot serve the reads, or when losing that machine would lose the data. Almost every hard question about it is really one question: what is a stale copy allowed to show. Synchronous replication to every follower stalls a write on the slowest one, so wait for a majority instead: with three replicas, one slow follower cannot stop the write, and a read quorum still overlaps the last write. With only two replicas a majority is both, so tolerating a slow follower needs at least three. The cost is that a follower lags, so reads that must be current go to the leader, and the leader confirms it still holds authority before serving them. Failover must preserve every committed write. And watch the paused leader: a heartbeat timeout promotes a follower while the old leader still thinks it leads, and now two nodes accept writes.
:::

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

:::beginner[Like I'm new]
Think of one person who writes everything in a single master notebook, and several helpers who copy it so more people can read at once. If the writer is ever away, the copies must not drift apart, and if the writer is lost, a helper must take over without losing anything that was already written. That is replication, and most of its trouble comes down to one question: what is a copy allowed to show while it is a little behind.

The first idea is who must confirm a write. Waiting for every helper to copy a change stalls whenever one helper is slow. Waiting for most of them is enough: with three copies, one slow helper cannot hold everyone up, and a reader who asks most of the copies is guaranteed to meet the newest change. Two copies is too few, because most of two is both of them.

The second idea is honesty about the copies. A helper always trails a little, so a question that must be exact goes to the writer. Before answering, the writer checks that it is still the writer, because during a handover two people can each believe they are in charge.

The third idea is the handover. When the writer is lost, a helper is promoted and takes over, and no change that was already confirmed may be lost in the swap.

The fourth idea is the quiet dangerous case: the old writer is not dead, just paused. A missed heartbeat promotes a helper, and then the old writer wakes and both accept changes at once. Two writers at the same time is the failure to design against. The one idea: confirm a change with most of the copies, send exact reads to the writer, and make handover preserve every confirmed change.
:::

Synchronous replication to every follower stalls the write on the slowest one. Wait for a majority instead: with three replicas, one slow follower cannot stop the write, and a read quorum still overlaps the last write. With only two replicas a majority is both, so tolerating a slow follower needs at least three.

The cost is that a follower lags, so route reads that must be current to the leader, and have the leader confirm it still holds authority before serving them. Failover must preserve every committed write.

Watch the paused leader: a heartbeat timeout promotes a follower while the old leader still thinks it leads, and now two nodes accept writes.

## Check yourself

:::check[Why does synchronous replication wait for a majority rather than every follower?]
Waiting on every follower stalls the write on the slowest one. With three replicas a majority tolerates one slow follower and a read quorum still overlaps the last write, though a follower still lags, so reads that must be current go to the leader.
:::

:::quiz[With three replicas, what does a read quorum of two and a write quorum of two give you?]
+ A read and a write share at least one replica, so the read sees the latest write
- Every replica holds the latest write
- The write waits for all three replicas
! R plus W above N makes the two sets overlap, so at least one replica in the read set saw the write. It does not mean every replica is current.
:::
