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

:::hurry[In a hurry]
[[Leader election]] picks one node to coordinate the others, so a single writer keeps one order. The difficulty is not the election but the detection, because a slow node and a dead node look the same across an unreliable network. A plain timeout is unsafe, since several nodes can time out together and several claim leadership, so a majority requirement and a generation number make the extra claims lose. A lease bounds how long a leader may act even if it cannot hear anyone, which answers a leader that pauses, but a lease alone does not stop a stopped-the-world process from resuming after its lease expired. The real fix is at the resource: a follower must reject a write that carries a stale generation, so a paused leader that wakes still cannot write. The failure that bites is a leader that freezes on a long pause, misses its heartbeat, a new leader starts, and the old one wakes and both write.
:::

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


:::beginner[Like I'm new]
Sometimes a group of machines needs one of them to be in charge, to decide the order of things, while the others follow. Leader election is how the group picks that one and how it notices when the leader stops working and picks a new one.

The hard part is telling a dead leader from a slow one. Across an unreliable network, a leader that is merely slow looks exactly like one that has died, so the group watches for missed signals and, after a wait, decides the leader is gone. But if the wait is too short, several machines can decide at the same time that they should be the new leader, and the group splits. The fix is to require that most of the group agree before a new leader counts, and to give each leader a rising number, so an old claim simply loses to a newer one.

There is a subtler danger. A leader can freeze for a long moment, long enough that the group elects a replacement, and then wake up still believing it leads. A time limit on how long a leader may act helps, but the sure fix is to make the shared thing being written check the leader's number and refuse anything from an old one. Think of a committee that needs one chair: if the chair falls silent the group elects a new one, and any note signed by the old chair is ignored. The one idea to carry: require a majority to elect, give each leader a rising number, and make the shared resource check it.
:::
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

:::quiz[Why must a resource reject a write that carries a stale generation?]
+ A paused old leader can wake and write after a new one has taken over, so the resource refuses the older term
- Generation numbers are cheaper than leases
- A new leader cannot write until the old one stops
! The lease can expire while a leader is paused, so the resource uses a generation or term to reject a write from a superseded leader.
:::
