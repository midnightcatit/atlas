---
title: How a coordination service works
last_reviewed: 2026-12-16
references:
  - Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)", USENIX ATC, 2014
  - etcd documentation, etcd.io
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[coordination service]] is a small cluster that agrees on a few facts: who is in the group, which node is the leader, and the current configuration. It holds very little data and serves it consistently, because everything else relies on that agreement being correct.

:::hurry[In a hurry]
A coordination service is a small cluster that agrees on a few facts: who is in the group, which node is the leader, and the current configuration. It holds very little data and serves it consistently, because everything else relies on that agreement. The agreement is consensus, usually [[Raft]]: a write is proposed, the leader appends it to a [[replicated log]], a majority must acknowledge it, and then it is committed and applied. An odd number of nodes, three or five, means a majority survives one or two failures. The failure that bites is a lost quorum: the cluster correctly refuses writes to avoid a [[split brain]], and every service that reads its configuration stalls at once, which is why the store is kept small and rarely on the hot path. A heartbeat that is too tight is the other sharp edge, since it declares a healthy but slow node dead and forces an election. It holds coordination data, never application rows.
:::

:::plain[In plain terms]
A coordination service is a small set of machines that all agree on the same few facts, like who is alive and who is in charge. Other systems read those facts and trust them.
:::

## Requirements

### Above the line

- Agree on membership and the leader.
- Serve configuration consistently.
- Notify a client when a value changes.

### Below the line

- Survive a minority node loss.
- Refuse writes rather than split the cluster.
- Keep only small coordination data.

## Core entities

- **Key:** a name in a small tree.
- **Watch:** a client's interest in a key.
- **Leader:** the node that proposes writes.
- **Quorum:** the majority that must agree.
- **Lease:** a time-bound claim, like leadership.

## API

The interface is a small key space with reads, writes, and watches, plus a session.

```text
create /leader "node-3" ephemeral
get    /config/db
watch  /members
```

## High-level design


:::beginner[Like I'm new]
A coordination service is a small cluster whose whole job is to agree on a few small facts, like which machines are currently alive, which one is in charge, and what the shared settings are. It is not where the real data lives; it is where the group agrees on who and what, so every other part of the system can rely on the same answer.

The way it agrees is consensus. One node acts as the leader, and when someone wants to change a fact, the leader writes it into a shared log and waits until a majority of the nodes have a copy before calling it final. Because most nodes must agree, two halves of the cluster cannot both decide different things. The cluster size is odd, three or five, so a majority still exists after one or two machines fail.

Two things make it delicate. If the cluster loses its majority, it correctly stops accepting changes so the two sides cannot drift apart, but that also means every service reading its settings stalls, so it is kept small and out of the busy request path. And it watches the health of its members with a heartbeat; if that is set too tight, a slow but healthy node is wrongly declared dead and an election starts. Think of a small committee that keeps the official roster and the rules: everyone trusts its record, so it must never give two versions of the truth. The one idea to carry: a tiny, careful cluster for the facts everyone agrees on, and nothing else.
:::
1. A client opens a session to any member.
2. A write is proposed and the leader appends it to the log.
3. A majority of members acknowledge the append.
4. The write commits and is applied to the key tree.
5. Watchers on that key are notified.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Consensus is the design, and [[Raft]] is the usual shape: one leader, an append-only log, and a rule that a write commits only when a majority has it. An odd cluster size, three or five, keeps a majority after a failure, which is the whole reason for the count. The parts that bite are a lost quorum and a jumpy failure detector: without a majority the cluster correctly refuses writes, which is also an outage for everything that reads its configuration, and a heartbeat that is too tight declares a healthy node dead and starts an election. Keep only coordination data here, never the application rows.

## Check yourself

:::check[Why does a coordination cluster use an odd size of three or five?]
An odd size keeps a majority after a failure, which is the whole reason for the count. Without a majority the cluster correctly refuses writes, which is safe but is also an outage for everything that reads its configuration, so only coordination data lives here.
:::
