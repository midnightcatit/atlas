---
title: Leader election and failure detection
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)", 2014
  - Leslie Lamport, "The Part-Time Parliament", 1998
---

[[Leader election]] picks one node to coordinate the rest, and failure detection notices when it stops. Both have to work while the network lies: a node that is slow can look dead, and a node that is dead can look alive.

:::plain[In plain terms]
In plain terms, leader election picks one node to coordinate the rest, and a [[heartbeat]] plus a timeout notices when it stops.
:::

## Requirements

- Choose one node to coordinate, so a single writer keeps the order.
- Detect when that node stops, without waiting forever.
- Prevent two nodes from both believing they lead.

## Core entities

- **Heartbeat:** a periodic ping that says "still alive".
- **Timeout:** how long without a heartbeat before a node is presumed dead.
- **Lease:** a bounded term during which a leader may act.
- **Generation:** the number that makes an old leader lose to a new one.

## High-level design

Followers expect a heartbeat from the leader. When it stops for longer than the timeout, they start an election, and a majority must agree on the new leader. A lease bounds the old leader: past its term, it must stop acting, even if it cannot hear anyone.

The election needs a majority, so two partitions cannot each elect a leader.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Electing on a plain timeout is unsafe: a slow network makes several nodes time out at once and several claim leadership. A quorum and a generation number make the extra claims lose, because only one candidate can win a majority in a term.

The dangerous case is not death but a pause. A leader frozen by a long garbage-collection stop misses its heartbeat, a new leader starts, and the old one wakes still believing it leads. A lease alone does not stop it, because the paused operation can resume after the lease expires. The resource itself must reject a write that carries a stale generation, or the two leaders both write.

## Check yourself

:::check[Why is a lease alone not enough to stop two leaders?]
A long garbage-collection pause can freeze a leader past its lease; a new leader starts, and the old one wakes still believing it leads, and the paused operation can resume. The resource must reject a write that carries a stale generation.
:::
