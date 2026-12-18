---
title: Consistent hashing
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 6
  - Amazon, "Dynamo: Amazon's Highly Available Key-value Store", 2007
  - Redis documentation, "Cluster specification"
---

[[Consistent hashing]] maps a key to one node so that adding or losing a machine moves a little data, not all of it. Plain modulo hashing fails this: change the number of nodes by one and almost every key remaps, which is a cache miss storm or a full data shuffle.

:::plain[In plain terms]
In plain terms, [[consistent hashing]] maps keys and nodes onto a ring, so adding or losing a node moves a little data instead of almost all of it.
:::

## Requirements

- Assign each key to one node without a central lookup table.
- Move only a small share of the keys when a node joins or leaves.
- Spread the load evenly, even though nodes differ in size.

## Core entities

- **Ring:** the hash space, drawn as a circle.
- **Token:** a point where a node sits on the ring.
- **[[Virtual node]]:** one physical node placed at many points, so its load evens out.
- **Successor:** the next node clockwise, which owns the keys between the two.

## High-level design

Hash each key and each node onto the ring. A key belongs to the first node clockwise from its hash. Add a node and it takes only the keys between it and its neighbour; remove one and its neighbour takes them back.

Because the assignment follows from the ring, every node computes the same owner for a key with no shared table.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The ring spreads keys, not traffic. One hot key still lands on one node, so the ring alone does not fix a hot spot. Place each node at many points on the ring so the load is even, and copy each key to the next few nodes so a node loss is covered before the ring rebalances.

Replication on the ring is the usual pairing: the next N nodes own the key's copies.

## Check yourself

:::check[Why does consistent hashing not fix a hot key?]
The ring spreads keys, not traffic, so one hot key still lands on one node. Placing each node at many points evens the load, and copying a key to the next few nodes covers a node loss before the ring rebalances.
:::
