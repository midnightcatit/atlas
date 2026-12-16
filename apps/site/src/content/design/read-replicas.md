---
title: Read replicas
last_reviewed: 2026-12-16
references:
  - PostgreSQL documentation, "High Availability, Load Balancing, and Replication"
  - Hello Interview, "Scaling Reads", hellointerview.com/learn/system-design
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
---

Read replicas are followers that copy the primary and serve reads. They lift read throughput and cut latency, at the price of replication lag. The whole design is the routing rule for which reads may go to a replica.

## Requirements

- Serve reads from followers, so read load does not sit on the primary.
- Keep writes on the primary, so one node holds the order.
- Route a read to a replica only when its staleness is acceptable.

## Core entities

- **Primary:** the node that takes every write.
- **Read replica:** a follower that serves reads and lags.
- **Lag:** how far a replica is behind the primary.
- **Routing rule:** the rule that sends a read to a replica or the primary.

## High-level design

The primary takes writes and streams them to the replicas. A read that can tolerate staleness goes to a replica and scales out; a read that must be current goes to the primary. A proxy or the application makes that choice per query.

Because replication is asynchronous, the replica lags, so a read just after a write may not see it.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Sending every read to a replica is the bug: a user who just wrote reads their own stale data and thinks the save failed. Send that user to the primary for a short window after a write, or pin them to a replica that has caught up.

The lag also matters at failover. A replica that is behind becomes the new primary and the writes it never received are gone, so size the replica count and the sync mode against the data you can afford to lose.
