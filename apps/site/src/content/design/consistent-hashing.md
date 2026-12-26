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

:::hurry[In a hurry]
Consistent hashing maps a key to one node so that adding or losing a machine moves a little data, not all of it. Plain modulo hashing ties every key to the node count, so one machine leaving remaps nearly every key, which on a cache is a miss storm and on a store is a shuffle of the whole dataset. The ring fixes that: each key and each node is hashed onto the same circle, a key goes to the first node clockwise, and a node join or departure moves only the range between it and its neighbour. Each physical node sits at several points on the ring, the virtual nodes, so the load is even and a departure spreads across several neighbours. The ring spreads keys, not traffic, so it does nothing for one hot key, which is why a hot-key answer is always paired with it. The mapping needs no central directory, since every node computes the owner from the same hash space.
:::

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


:::beginner[Like I'm new]
When data is spread across many machines, something has to decide which machine holds which piece. The simple way is to hash each key and take the remainder after dividing by the number of machines. That works until the number of machines changes: add or remove one, and almost every key now belongs to a different machine, so a cache loses nearly all its entries at once and a store has to move almost everything.

Consistent hashing avoids that by arranging both the keys and the machines on a circle. Each machine is placed at one or more points on the circle, and each key is placed on it too by hashing. A key is stored on the first machine you meet going around the circle from where the key landed. Now when a machine leaves, only the keys in the small arc it was responsible for have to move to the next machine, and everything else stays put. A machine joining takes over its own arc and nothing else.

Placing each machine at several points, rather than one, keeps the arcs a similar size, so one machine does not end up with a huge share. There is one thing this does not fix: a single very popular key still lands on a single machine, because the circle spreads keys evenly and not traffic. Think of seats around a round table with guests told to sit at the next free seat clockwise from their name card: one guest leaving shifts only the few people seated between the two seats. The one idea to carry: put nodes and keys on a ring, and let one node leaving move only its own slice.
:::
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

:::quiz[What does consistent hashing move when one node joins the ring?]
+ Only the keys that now belong to the new node, a share of the total
- Almost every key, because the hash of each key changes
- No keys, until an operator triggers a rebalance
! A key maps to the next node on the ring, so a new node takes a slice from its neighbours and leaves the rest where they are.
:::
