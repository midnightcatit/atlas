---
tier: working
domain: distributed systems
kind: concept
related: [linearizability, availability, partition, consistency]
last_reviewed: 2026-12-18
---

The result that under a network partition a system cannot be both linearizable and available, so it must give up one.

## In plain terms

:::plain[In plain terms]
CAP says that when the network splits a system into parts that cannot talk to each other, you have to choose. You can refuse some requests so that no one sees stale data, or you can keep answering on both sides and accept that the two halves may disagree until the network heals. During a partition you cannot have both. Outside a partition, you usually can.
:::

## A concrete example

Two replicas of a database are cut off from each other. A client writes to the first and then reads from the second. If the system insists on [[linearizability]], the second must refuse the read, because it cannot tell whether it is up to date. If it insists on availability, it answers and may return the old value. Which is worse depends on the data: a stale balance is tolerable in a chat app and not in a bank, and the choice is made per service.

## Where you meet it

You meet CAP when people label a store "AP" or "CP": Cassandra and Dynamo lean available, while HBase and a consensus store like etcd lean consistent. The related [[PACELC]] rule extends it, noting that even without a partition you still trade latency against consistency, since a consistent read may have to wait for a round trip. The theorem is a design compass, not a law that decides the whole system.

## Related terms

- [[linearizability]]
- [[availability]]
- [[partition]]
- [[consistency]]

## Used in

- [CAP and PACELC](/design/cap-and-pacelc)
- [44 Distributed systems](/software/distributed-systems)
- [59 The trade-offs](/mental-model/the-tradeoffs)
