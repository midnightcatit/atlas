---
title: Design a key-value store
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - DeCandia et al., "Dynamo: Amazon's Highly Available Key-value Store", SOSP, 2007
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 1, 2020
  - Giuseppe DeCandia et al., "DynamoDB", Amazon, 2022
---

A [[key-value store]] maps a key to an opaque value with very low latency, and the design question is how to scale that map past one machine. The hard part is not the get and the put; it is agreeing what a get returns when replicas disagree, and keeping the cluster usable when a node dies.

:::hurry[In a hurry]
A key-value store is a distributed map from a key to an opaque value, built from a single node up to a replicated cluster. Keys are placed on a ring with [[consistent hashing]], so adding a node moves only a slice, and each key is replicated to a few nodes. The caller picks how many replicas must agree for a read and a write: when R + W > N, a read meets at least one replica that saw the latest acknowledged write, so lowering W trades freshness for write availability. A version on every write is what lets a stale replica be told from a fresh one, and a [[vector clock]] keeps both sides of a concurrent write instead of dropping one. The failure that bites is a hot key, which hashes to one node and takes the traffic of the whole fleet, so it is detected and split or cached. The trade-off is repair: replicas are reconciled in the background, since a node that was down has missed writes.
:::

:::plain[In plain terms]
A key-value store is a giant dictionary: give it a key, get back a value. One machine holds only so much, so the keys are split across many machines. Because copies live on more than one machine, the store must decide how many copies agree before a read or write counts, and how to fix copies that drift apart.
:::

## Requirements

- `get(key)` and `put(key, value)` with single-digit-millisecond latency.
- Scale horizontally, so adding a node adds capacity without a full reshuffle.
- Survive a node loss without losing data, and keep accepting writes while the number of available replicas stays at or above the write quorum `W`.
- Tunable consistency: let the caller trade read speed against freshness.
- Values are opaque; the store does not query inside them.

Below the line: range queries, secondary indexes, and transactions across keys. The access pattern is point lookups, so the design optimizes the key path and leaves querying to a store built for it.

## Core entities

- **Key:** the partition key, hashed onto the ring.
- **Value:** the opaque blob, versioned by a [[vector clock]] or a timestamp.
- **Node:** a member of the ring, owning a range of the key space.
- **Replica:** a copy of a key's value on a neighbouring node for durability.
- **Version:** the record of which write won when two replicas diverge.

## API

```text
put(key, value)
get(key) -> value
```

```text
get(key, consistency=QUORUM)   # collect R responses, then pick the newest version
put(key, value, consistency=QUORUM)  # wait for W acks
```

The caller sets `R` and `W`. When `R + W > N`, a read touches at least one replica that saw the latest write, but it still needs a version to tell which value is newest, so every write carries a version and concurrent versions are reconciled by a rule.

## High-level design


:::beginner[Like I'm new]
A key-value store is a large shared map: you give it a name, it gives you back a value, and it spreads those pairs across many machines so it can hold more and serve more than one machine could. The simplest version keeps each pair on the machine chosen by its name, with a copy on another machine for safety.

The interesting choice is how many copies must agree. When you write a value, it can be written to a few machines; when you read, you can ask a few. If the numbers you ask to read and to write add up to more than the number of copies, then any read is guaranteed to meet at least one machine that saw the latest write, so you get a fresh value. Asking fewer on the write side makes writes fast but lets a read return an old value. So the same store can be tuned to favour speed or to favour freshness, per request.

Two things make this hold together. Every write carries a version, so the store can tell which of two copies is newer, and if two writes happened at the same time it keeps both rather than silently dropping one. And copies that fell behind, on a machine that was briefly down, are brought up to date in the background. The thing that hurts is a single popular name: it lives on one machine and can take the traffic of the whole fleet, so it is spotted and either split or cached. Think of a set of lockers with a rule for how many must confirm a change before it counts. The one idea to carry: spread the names, let each read and write choose how many copies must agree, and repair the copies quietly.
:::
1. Hash the key onto a ring with [[consistent hashing]], so each node owns a range.
2. Replicate each key to the next `N` nodes on the ring for durability.
3. A write goes to all replicas; it succeeds when `W` of them acknowledge.
4. A read gathers `R` replicas and returns the newest version it sees.
5. A background process repairs replicas that disagree, using hinted handoff and anti-entropy.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The design turns on the quorum: `R + W > N` gives strong-enough reads, and lowering `W` buys write availability at the cost of conflicts to resolve. [[consistent hashing]] spreads keys so a node join moves only a slice, and a [[virtual node]] per machine smooths the load. Conflicts are resolved by a version rule: last-writer-wins on a timestamp is simple and can drop a concurrent write, so a [[vector clock]] keeps both and lets the application merge. The failure that bites is a hot key: one key hashed to one node takes the traffic of the whole fleet, so hot keys are detected and split or cached. Repair runs continuously, because a node that was down will have missed writes.

## Check yourself

:::check[Why does the design use a quorum where R plus W is above N?]
Overlapping read and write quorums give strong-enough reads, so a read of the majority set sees the latest write. Lowering W buys write availability at the cost of conflicts still to resolve, and a vector clock keeps both sides of a concurrent write.
:::
