---
title: How a distributed ID service works
last_reviewed: 2026-12-16
references:
  - Twitter Snowflake announcement, blog.x.com, 2010
  - ULID specification, github.com/ulid/spec
  - Alex Xu, System Design Interview, 2020
---

A distributed [[ID service]] mints identifiers that no other node will mint, without a central round trip for each one. The ids are roughly ordered in time, so they work as primary keys in a database that is spread across many writers.

:::hurry[In a hurry]
A distributed ID service mints unique identifiers across many nodes without a central round trip, so each node generates ids on its own and two nodes cannot collide. The common design is Snowflake, a 64-bit id that packs a timestamp, a node id, and a per-node counter. The timestamp comes first, so ids sort by time, which keeps inserts at the end of a database index instead of scattering them across pages the way a random [[UUID]] does. The node id keeps two machines from minting the same id, and the counter allows several ids in the same millisecond. The weak point is the clock: a time sync that steps the clock back makes a node reissue ids it already used, so the generator refuses or waits until the time catches up. The trade-off is that a sortable id needs a little coordination, a node id and a clock, where a random UUID needs none but costs index health when used as a key.
:::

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


:::beginner[Like I'm new]
Every row in a database usually needs a unique name, an id. One machine can hand out ids in order by keeping a counter, but once the writes come from many machines a single counter is a bottleneck, and random ids have their own problem. A distributed ID service gives each machine the ability to make unique ids on its own.

The common way is to pack three things into each id: the current time, a number that identifies the machine, and a small counter. The time first means the ids come out in roughly the order they were made, which is useful when the id is used to sort or to store rows, because new rows go at the end instead of being sprinkled through the file. The machine number means two machines will never make the same id, and the counter lets one machine make several ids in the same instant.

The catch is the clock. If a machine's clock is corrected backwards after a time adjustment, it could make ids it already made, so the service checks for that and waits or refuses until the clock moves forward again. Think of ticket stubs numbered by time of arrival plus a booth number: two booths never clash, and the numbers sort by arrival, as long as no clock is reset. The one idea to carry: make ids locally from time, machine, and a counter, and guard the clock.
:::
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
