---
title: Design a unique id generator
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - IETF, RFC 4122, A Universally Unique IDentifier (UUID) URN Namespace, 2005
  - Twitter Engineering, "Announcing Snowflake", 2010
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 1, 2020
---

Every record in a distributed system needs a name that is unique forever. One database with an auto-increment counter gives that, until you run more than one writer, and then two machines hand out the same number. A unique id generator lets every machine mint an id no other machine will mint, without a central round trip.

:::hurry[In a hurry]
Every record in a distributed system needs a name that is unique forever. One database with an auto-increment counter gives that, until you run more than one writer, and then two machines hand out the same number. A unique id generator lets every machine mint an id no other machine will mint, without a central round trip. The shape is a timestamp for order, a node id for uniqueness, and a sequence for rate within a millisecond. A node leases its id once at boot, so two nodes never share one, then mints ids locally with no network call, packing timestamp, node id, and sequence into one 64-bit integer. The bit budget is the whole trade: more timestamp bits last longer, more sequence bits allow more ids per millisecond, and node bits cap the fleet. The failure that bites is a clock that steps backward, from a time correction, which makes a node reissue ids it already used, so a write silently overwrites another row. The guard is to refuse to mint while the clock is behind the last timestamp.
:::

:::plain[In plain terms]
Two servers both need to name new rows, and if they both just count up they will collide. The fix is to give each machine its own number and mix in a timestamp and a per-machine counter, so every id is unique without a central server, and ids still sort roughly in time order.
:::

## Requirements

- Mint ids that are unique across all nodes, with no central round trip per id.
- Ids sort roughly by creation time, so they work as keys and range scans.
- A node mints ids with no network round trip, so the network being down does not stop it.
- Ids fit in a 64-bit integer, or a compact string, for storage and indexing.
- Handle clock problems without ever reissuing an id.

Below the line: monotonicity within a node, configurable epoch, and a human-readable variant. The id is minted on the write path, so it is fast; the only waits are up to a millisecond on a sequence overflow, and a pause while the clock catches up after a step back.

## Core entities

- **Node id:** the machine's number, leased at boot and reused only after the lease expires and the old machine is fenced; fencing stops new ids, not ids already minted.
- **Timestamp:** milliseconds since an epoch, the leading part of the id.
- **Sequence:** a per-node counter within one millisecond, the trailing part.
- **Epoch:** the start time the timestamp counts from, a design choice.

## API

The generator is a library call, not a network call, with a small control surface for node ids.

```text
id = (timestamp_ms << 22) | (node_id << 12) | sequence
```

```http
GET /v1/nodes/{node_id}   # lease a node id at startup
```

The caller gets a 64-bit integer. The node id is leased once at boot from a small [[coordination service]], so two nodes never share one.

## High-level design

1. At boot, a node leases a node id from a coordination service.
2. On each request it reads the clock and takes the current millisecond.
3. It packs timestamp, node id, and a per-millisecond sequence into one integer.
4. If the sequence overflows within a millisecond, it waits for the next millisecond.
5. If the clock steps backward, it refuses to mint until the clock catches up.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a workshop where every item needs a serial number stamped on it, and there is more than one stamp, so no two machines may ever stamp the same number. If each machine just counted up from one, they would collide almost at once. So each machine is given its own little number, and it builds the serial from that plus the exact time and a within-the-millisecond counter. That is a unique id generator.

The first idea is why not one shared counter. A single counter would never collide, but every machine would have to ask it for each number, and that round trip is slow and becomes a single point of failure. Giving each machine its own slice removes the round trip entirely.

The second idea is what goes into the number. The leading part is the time, so the serials sort roughly in the order they were made. The middle is the machine's own number, so two machines never produce the same one. The tail is a small counter, so a single machine can stamp several items in the same millisecond without repeating.

The third idea is how the parts are sized. It is a trade: give more room to the time and the numbers last further into the future; give more room to the counter and a machine can stamp more per millisecond; the rest limits how many machines exist. You pick the split for your system.

The last idea is the clock. If the time jumps backward, a machine would start reissuing numbers it already used, and a new item would silently overwrite an old one. So the generator watches the clock and simply refuses to stamp anything until time moves forward again. The one idea: time for order, machine number for uniqueness, a counter for burst, and a guard against a clock that goes backward.
:::

The shape is a [[id service]] in miniature: a timestamp for order, a node id for uniqueness, and a sequence for rate within a millisecond. The bit budget is the whole trade: more timestamp bits last longer, more sequence bits allow more ids per millisecond, and node bits cap the fleet. The failure that bites is a clock that steps backward, from an NTP correction or a leap, which makes a node reissue ids it already used, so a write silently overwrites another row. The guard is to refuse to mint while the clock is behind the last timestamp. Where a central counter is acceptable, [[Redis]] `INCR` or a database sequence is the simpler alternative.

## Check yourself

:::check[Why does a backward clock step break the generator?]
A node reissues ids it already used, so a write silently overwrites another row. The guard is to refuse to mint while the clock is behind the last timestamp, and the bit budget trades time range against ids per millisecond and fleet size.
:::
