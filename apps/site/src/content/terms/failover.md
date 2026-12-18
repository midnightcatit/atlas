---
tier: working
domain: distributed systems
kind: mechanism
related: [leader election, split brain, quorum, availability zone]
last_reviewed: 2026-12-18
---

Moving the leader role to another node when the current leader stops responding.

## In plain terms

:::plain[In plain terms]
Failover is handing the leader role to another node when the current leader stops answering. The cluster notices the silence, holds an election, and one node takes over and resumes the writes. Done well it is automatic and quick, and it never lets two leaders run at once, because two leaders accepting writes is how a cluster loses data.
:::

## A concrete example

A three-node cluster loses its leader. The two remaining nodes hold an election, and one wins only by collecting a majority, which here means a single vote plus its own. The win takes a second or two, and clients that were connected to the old leader reconnect to the new one and carry on. Because a majority is required, a split network cannot produce two leaders, and the worst case is a short spell with no leader instead of two writing at once.

## Where you meet it

You meet failover in clustered databases and coordination stores like etcd and ZooKeeper, in managed cloud databases that promise a standby, and in DNS and load balancers that move traffic when a health check fails. The watchword is that no two nodes may believe they are in charge, the [[split brain]] problem, and the majority rule is the standard guard against it. Underneath it all is a [[leader election]] and the [[quorum]] that decides who may lead.

## Related terms

- [[leader election]]
- [[split brain]]
- [[quorum]]
- [[availability zone]]

## Used in

- [Failover and disaster recovery](/design/failover)
- [56 Reliability and disaster recovery](/cloud/reliability-and-dr)
