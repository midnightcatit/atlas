---
title: Design a distributed counter
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Paolo Boldi and Sebastiano Vigna, "HyperANF", 2011
  - Instagram Engineering, "What Powers Instagram", 2011
  - Redis Documentation, "INCR", 2024
---

A distributed counter counts likes, views, or follows at high write volume without a single hot row. The naive design, one row per counter, is a bottleneck: every like on a viral post writes the same row, and the row cannot be updated faster than one machine allows. The fix is to spread the increments across many places and sum them on read.

:::plain[In plain terms]
Counting likes sounds trivial until a post gets a million of them, and every one tries to update the same number at once. The trick is to let many servers each keep a partial count, then add the parts together when someone asks for the total. No single place has to absorb every write.
:::

## Requirements

- Increment a counter at very high write volume.
- Read the total within a few seconds of the last write.
- Survive a node loss without losing increments.
- Handle a hot counter, one taking most of the writes.
- Give an exact total, or a bounded-error estimate where exact is too costly.

Below the line: per-user dedupe, time-windowed counts, and distinct-count estimates. Writes dominate, so the design spreads them; the read can be approximate where the product allows it.

## Core entities

- **Counter:** a logical tally, such as likes on one post.
- **Shard:** one partial count of a counter, on one node.
- **Delta:** a single increment applied to one shard.
- **Aggregate:** the sum of the shards, computed on read.

## API

```text
incr(counter_id, delta=1)
get(counter_id) -> total
```

```http
POST /v1/counters/{id}/incr
GET  /v1/counters/{id}
```

The increment names the counter and the amount. The read returns the summed total, computed from the shards, cached briefly so a hot read does not sum on every call.

## High-level design

1. An increment picks a shard, [[round-robin]] or by hash of the actor, so writes spread.
2. The shard applies the delta in memory or in its own row.
3. Shards are replicated, so a node loss keeps the partial counts.
4. A read sums the shards, either on demand or from a cached aggregate.
5. A background job folds shards together as the write rate falls, keeping the count small.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The design splits a single logical counter across many [[partition]]s. Pick a shard by a key that spreads the load, such as the hash of the acting user, so a million likes land on many shards instead of one row. The read sums the shards, and the sum is cached for a second or two. Where an exact total is not required, a count-min sketch estimates a frequency in fixed memory, and a HyperLogLog estimates a distinct count, such as unique viewers, not repeats. The failure that bites is a hot shard: if the shard key is the counter itself, every write hits one node, so the key is chosen to spread the load.

## Check yourself

:::check[Why is the shard key chosen to spread the load rather than the counter id?]
If the shard key is the counter itself, every write hits one node. Hashing a key that spreads, such as the acting user, sends a million likes across many shards, and the read sums them, with a sketch for an approximate total where an exact one is not needed.
:::
