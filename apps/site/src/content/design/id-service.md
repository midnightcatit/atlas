---
title: How a distributed ID service works
last_reviewed: 2026-12-16
references:
  - Twitter Snowflake announcement, blog.x.com, 2010
  - ULID specification, github.com/ulid/spec
  - Alex Xu, System Design Interview, 2020
---

A distributed [[ID service]] mints identifiers that no other node will mint, without a central round trip for each one. The ids are roughly ordered in time, so they work as primary keys in a database that is spread across many writers.

:::plain[In plain terms]
A distributed ID service hands out unique numbers to many machines at once, so a database with many writers never makes the same id twice, and the ids still sort by time.
:::

## Requirements

### Above the line

- Mint a unique id on any node.
- Avoid a round trip per id.
- Keep ids roughly time-ordered.

### Below the line

- Survive a clock change.
- Give sortable keys for a sharded store.
- Avoid a single hot counter.

## Core entities

- **Snowflake id:** timestamp, node id, and counter in 64 bits.
- **Node id:** the part that stops collisions.
- **Counter:** the sequence within a millisecond.
- **Epoch:** the fixed start the timestamp counts from.
- **Range:** a reserved block of ids from a shared source.

## API

The interface is one call, next id, and it never blocks on a central server.

```text
next_id() -> 1541815603606036480
# 41 bits time | 10 bits node | 12 bits counter
```

## High-level design

1. The generator reads its clock and its node id.
2. It increments the per-millisecond counter.
3. It packs time, node, and counter into one 64-bit id.
4. If the counter overflows in a millisecond, it waits for the next.
5. If the clock jumps back, it refuses or waits until it catches up.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Time order is the design, and it is why a Snowflake id beats a [[UUID]] as a database key: an ordered key keeps inserts at the end of the index, while a random key writes to pages at random and fragments it. Pack a timestamp, a node id, and a counter, so a node mints ids without asking anyone and two nodes cannot collide. The clock is the weak point: a backwards step makes a node reissue ids, so refuse or wait until the time catches up. And avoid the one shared counter that the whole design was meant to remove.

## Check yourself

:::check[Why does a Snowflake id beat a random UUID as a database key?]
An ordered id keeps inserts at the end of the index, while a random key writes to pages at random and fragments it. A timestamp, a node id, and a counter let a node mint ordered ids without asking anyone, and a backward clock step is refused or waited out.
:::
