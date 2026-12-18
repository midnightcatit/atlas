---
tier: working
domain: distributed systems
kind: mechanism
related: [quorum, raft, leader, replicated log]
last_reviewed: 2026-12-18
---

Getting several nodes to agree on one value even when some fail, such as the next log entry or who is in charge.

## In plain terms

:::plain[In plain terms]
Consensus is how a group of machines agrees on a single value, like the next entry in a log or who is in charge, even when some of them crash or the network splits. They exchange messages and commit a value only once a majority has accepted it. A small failed minority, then, cannot change the outcome or let two different values both win, which is the whole point.
:::

## A concrete example

A cluster of five servers can lose two and keep working, because a majority of three can still decide. A leader proposes "append this entry", the followers acknowledge it, and the moment three servers including the leader hold it, the entry is committed. If the leader then dies, a new leader must first gather the votes of a majority, and it can only win if its log is at least as complete as theirs, so an already committed entry is never lost.

## Where you meet it

You meet consensus behind etcd, ZooKeeper and Consul, the small reliable stores that hold a cluster's configuration and locks. [[Raft]] and Paxos are the two best-known algorithms, and a [[replicated log]] built on either is the backbone of a distributed database. Every time a system elects a leader, or agrees on which of two versions is newer, it is running some form of this, and the quorum is the price it pays for safety.

## Related terms

- [[quorum]]
- [[raft]]
- [[leader]]
- [[replicated log]]

## Used in

- [Consensus](/design/consensus)
- [44 Distributed systems](/software/distributed-systems)
