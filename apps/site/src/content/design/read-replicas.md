---
title: Read replicas
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - PostgreSQL documentation, "High Availability, Load Balancing, and Replication"
  - Hello Interview, "Scaling Reads", hellointerview.com/learn/system-design
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
---

Read replicas are followers that copy the primary and serve reads. They lift read throughput and cut latency, at the price of replication lag. The whole design is the routing rule for which reads may go to a replica.

:::hurry[In a hurry]
Read replicas are followers that copy the primary and serve reads. They lift read throughput and cut latency, at the price of replication lag. The whole design is the routing rule for which reads may go to a replica. The primary takes writes and streams them to the replicas, a read that can tolerate staleness goes to a replica and scales out, and a read that must be current goes to the primary; a proxy or the application makes that choice per query. The bug is sending every read to a replica, because a user who just wrote reads their own stale data and thinks the save failed. A fixed window on the primary is only a best effort, since a replica can lag longer than the window, so the user is routed to the primary until a replica has applied their write, or the write is read back from the primary. The lag also matters at failover: a replica that is behind becomes the new primary and the writes it never received are gone, so the replica count and the sync mode are sized against the data you can afford to lose.
:::

:::plain[In plain terms]
In plain terms, read replicas are [[follower|followers]] that copy the primary and serve reads, so read load does not sit on one node.
:::

## Requirements

- Serve reads from followers, so read load does not sit on the primary.
- Keep writes on the primary, so one node holds the order.
- Route a read to a replica only when its staleness is acceptable.

## Core entities

- **Primary:** the node that takes every write.
- **[[Read replica]]:** a follower that serves reads and lags.
- **Lag:** how far a replica is behind the primary.
- **Routing rule:** the rule that sends a read to a replica or the primary.

## High-level design

The primary takes writes and streams them to the replicas. A read that can tolerate staleness goes to a replica and scales out; a read that must be current goes to the primary. A proxy or the application makes that choice per query.

Because replication is asynchronous, the replica lags, so a read just after a write may not see it.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a busy office where one clerk does all the writing in the master record, and a few assistants keep copies to answer questions. The assistants copy the master as updates arrive, and people reading from an assistant get an answer fast, without waiting behind the writer. That is read replication: one place takes the changes, copies serve the questions, and the price is that a copy can be a little behind.

The first idea is the split. Writes all go to the master, so there is one agreed order. Reads that can live with a slight delay go to an assistant and spread the load. Reads that must be exact go to the master. Someone has to decide, per question, which side to use.

The second idea is the trap that bites: a person updates the record and immediately asks to see it. If that question goes to an assistant, the copy may not have the change yet, so the person sees the old version and thinks their save failed. Sending an approximate delay after a write is only a guess, because an assistant can fall behind longer than you expected. The reliable fix is to send that person's reads to the master until an assistant has caught up with their change, or to read the change straight back from the master.

The third idea is what happens when the master steps down. An assistant that is behind is promoted and takes over, and any changes it never received are simply gone. So you keep enough assistants, and you choose how many must confirm a change, based on how much you can afford to lose. The one idea: writes to one place, reads to the copies, but never let a reader who just wrote chase their own tail.
:::

Sending every read to a replica is the bug: a user who just wrote reads their own stale data and thinks the save failed. A fixed window on the primary is only a best effort, because a replica can lag longer than the window. Route the user to the primary until a replica has applied their write, or read the write back from the primary, and call a time window a mitigation rather than a guarantee.

The lag also matters at failover. A replica that is behind becomes the new primary and the writes it never received are gone, so size the replica count and the sync mode against the data you can afford to lose.

## Check yourself

:::check[Why is a fixed window on the primary only a mitigation?]
A replica can lag longer than the window, so a user who just wrote can still read stale data and think the save failed. Route the user to the primary until a replica has applied their write, and call the window a mitigation, not a guarantee.
:::

:::quiz[What do read replicas buy?]
+ Read capacity, since reads spread across copies, at the cost of replicas that lag the primary
- Strong consistency for every read
- Faster writes
! Replicas take read load off the primary, but they lag, so a read may be stale. A read that must be current goes to the primary.
:::
