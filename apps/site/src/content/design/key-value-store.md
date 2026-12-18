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
