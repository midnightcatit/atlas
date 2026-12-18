---
tier: working
domain: distributed systems
related: [leader, replication, read replica, consistency]
last_reviewed: 2026-12-18
---

A node that copies the leader writes in order and can serve reads, possibly a little behind.

## In plain terms

:::plain[In plain terms]
A follower is a node that keeps the same log as the leader, applying the entries in the same order, so it holds the same data and can take over if the leader fails. It can also answer reads, which spreads the load off the leader. The catch is that a follower may lag by a moment, so a read from it can be slightly behind the very latest write.
:::

## A concrete example

A database runs one leader and two followers. The leader accepts a write and appends it to the log as entry 42; the followers apply entry 42 within a few milliseconds. A user who writes and then immediately reads from a follower may not see their own row yet, because the follower has not caught up, a violation of [[read-your-writes]] that shows up under load when the lag grows. The leader cannot be read for everything, so the traffic is split by what each query can tolerate.

## Where you meet it

You meet followers in replicated databases, where the leader takes writes and followers serve reads, and in consensus systems like [[Raft]], where followers accept the leader's log and vote in elections. A [[read replica]] is a follower dedicated to reads, and lag is the number that matters: a reporting query is fine with a follower a second behind, a checkout confirmation is not. The trade is always the same, more read capacity for a small, bounded staleness.

## Related terms

- [[leader]]
- [[replication]]
- [[read replica]]
- [[consistency]]

## Used in

- [Read replicas](/design/read-replicas)
- [Replication](/design/replication)
- [44 Distributed systems](/software/distributed-systems)
