---
title: How a coordination service works
last_reviewed: 2026-12-16
references:
  - Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)", USENIX ATC, 2014
  - etcd documentation, etcd.io
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[coordination service]] is a small cluster that agrees on a few facts: who is in the group, which node is the leader, and the current configuration. It holds very little data and serves it consistently, because everything else relies on that agreement being correct.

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
