---
tier: working
domain: distributed systems
kind: concept
related: [consensus, raft, replicated log, leader election]
last_reviewed: 2026-12-18
---

A majority of nodes, floor(N/2) + 1, whose agreement is enough to accept a value. It allows a minority to fail.

## In plain terms

:::plain[In plain terms]
A quorum is a majority of the members of a group. In a distributed system a decision is accepted once a quorum agrees, and that is enough even if the rest are slow or down. Because any two majorities overlap in at least one member, a value accepted by one quorum cannot be overwritten by another, which is what makes the decision safe.
:::

## A concrete example

A five-node cluster needs three nodes for a quorum, so it can lose two and still work. A four-node cluster also needs three, so it survives only one failure, which is why clusters are usually odd-sized. If the network splits 3 to 2, the side with three keeps serving and the side with two refuses writes, so the two sides can never accept conflicting values.

## Where you meet it

You meet quorums in every consensus system: etcd, ZooKeeper, Consul, and the [[Raft]] and Paxos protocols. Databases such as Cassandra let you set read and write quorums so the two overlap. A "lost quorum" error in Kubernetes or etcd means the cluster lost majority contact and stopped accepting changes on purpose.

## Related terms

- [[consensus]]
- [[raft]]
- [[replicated log]]
- [[leader election]]

## Used in

- [Quorums](/design/quorums)
- [Distributed systems](/software/distributed-systems)
