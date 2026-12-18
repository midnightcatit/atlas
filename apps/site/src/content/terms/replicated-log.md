---
tier: working
domain: distributed systems
related: [raft, consensus, quorum, log offset]
last_reviewed: 2026-12-18
---

An ordered list of commands copied to every node, applied in the same order, so every node reaches the same state.

## In plain terms

:::plain[In plain terms]
A [[replicated log]] is one list of commands that every node in a group holds in the same order. Each node applies the commands in sequence, so from the same starting state they all arrive at the same state. The log is what makes consensus concrete: agreeing on the contents and order of the log is the same as agreeing on the order of every change.
:::

## A concrete example

Three nodes each hold the log [set x=1, set x=x+2, set y=7]. Applying all three in order gives x=3 and y=7 on each node. If a node missed the second entry, the leader sends it the missing range and it applies that before continuing, so it cannot diverge. A node added to the group is sent the whole log, or a snapshot plus the tail, and ends up with the same state.

## Where you meet it

You meet the replicated log in [[Raft]] and Paxos, in etcd, Consul and CockroachDB, and in Kafka when it is used as an ordered log. It is the backbone of systems that must agree despite failures: configuration stores, [[leader election]] and distributed databases. Its interface is usually append, read from an index, and a commit index.

## Related terms

- [[raft]]
- [[consensus]]
- [[quorum]]
- [[log offset]]

## Used in

- [Consensus](/design/consensus)
- [Distributed systems](/software/distributed-systems)
