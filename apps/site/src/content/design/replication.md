---
title: Replication
last_reviewed: 2026-12-26
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - PostgreSQL documentation, "High Availability, Load Balancing, and Replication"
---

Replication keeps a copy of the data on more than one node, so a lost machine is not a lost dataset and reads can spread. The concept, one [[leader]] and its [[follower|followers]], is one page, [distributed systems](/software/distributed-systems). This page is the applied design: how many copies a write must reach, which reads may hit a stale one, and the handover that must not lose a committed write.

:::hurry[In a hurry]
[[replication]] keeps more than one copy of the data, so a lost machine is not a lost dataset and reads can spread. The concept, one leader that takes every write and its followers that copy them in order, lives in [distributed systems](/software/distributed-systems); this page is the design you build on it. The parts are a leader, its followers, the replication stream between them, and a log position that says how far each follower has caught up. The requirements are three: keep the data on more than one node, serve reads from more than one copy, and survive the loss of the node that takes the writes. The design turns on two choices. One is who a read may hit: a follower always trails a little, so a read that must be current goes to the leader, and the leader confirms it still holds authority before serving it. The other is the handover: when the leader is lost, a follower is promoted, and no committed write may be lost. The rule that sizes both, how many copies a write must reach and why a majority is safer than every follower, is in the home module. What is applied here is the part list, the requirements, and the two decisions.
:::

:::plain[In plain terms]
[[replication]] keeps more than one copy of the data, so a lost machine is not a lost dataset. The concept, a leader and its followers, is in [distributed systems](/software/distributed-systems); this page is the applied design: the parts, the requirements, and the two decisions a read and a handover force.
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

The design question is who a read is allowed to hit, and how many copies a write must reach before the client is told it succeeded. The mechanism behind both is in [distributed systems](/software/distributed-systems).

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of one person who writes everything in a single master notebook, and several helpers who copy it so more people can read at once. That is replication: keep more than one copy of the data, so losing one machine is not losing the data. The general idea, the writer and the helpers, is in [distributed systems](/software/distributed-systems). This page is what you decide on top of it.

The parts are simple. One leader takes every write. Each follower copies the leader's log in the same order. A log position says how far a follower has caught up, which is its lag. The requirements are the three from the notebook: hold the data on more than one machine, let more than one machine answer, and survive the loss of the writer.

The decisions are two. A follower always trails a little, so a question that must be exact goes to the writer, and the writer checks that it is still the writer before answering, because during a handover two people can each believe they are in charge. And the handover itself: when the writer is lost, a helper is promoted, and no change that was already confirmed may be lost in the swap. The quiet case to design against is the writer who is not dead but paused, because a missed heartbeat promotes a helper and the old writer can wake still believing it leads.

How many helpers must confirm a change, and why a majority is safer than all of them, is the sizing rule, and it lives in the home module with the rest of the concept. The one idea here: a leader, followers that trail, and a handover that keeps every confirmed change.
:::

The leader is the only writer, and it confirms it still holds authority before serving a read that must be current. Failover promotes a follower and must carry every committed write, so the replica count and the sync mode decide how much an acknowledged write may lose.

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
