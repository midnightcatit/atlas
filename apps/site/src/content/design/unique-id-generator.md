---
title: Design a unique id generator
last_reviewed: 2026-12-14
references:
  - IETF, RFC 4122, A Universally Unique IDentifier (UUID) URN Namespace, 2005
  - Twitter Engineering, "Announcing Snowflake", 2010
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 1, 2020
---

Every record in a distributed system needs a name that is unique forever. One database with an auto-increment counter gives that, until you run more than one writer or more than one database, and then two machines hand out the same number. A unique id generator gives every machine a way to mint an id no other machine will mint, without asking a central authority on every request, and the better schemes make the id sort roughly by the time it was created.

:::plain[In plain terms]
Think of an id as a receipt number. A single shop with one till can just count up, 1, 2, 3. The moment there are two tills, both start at 1 and hand out the same number, so the receipt belongs to two sales. A distributed id generator solves this by giving each till its own slice of the number space, so till A only ever makes numbers ending one way and till B numbers ending another, and they never collide. The clever part is to squeeze a timestamp into the number, so an id also tells you when it was made and a list sorted by id is sorted by time. That matters because a stored list kept in id order stays sorted, and you can find a record from the id alone.
:::

## Requirements

Functional:

- Generate an id that is unique across the whole system, forever.
- Generate ids on many machines at once, without a per-id round trip to a central server.
- Make the id roughly time-ordered, so sorting by id sorts by creation time.
- Keep the id small enough to fit in a 64-bit integer or a short string, so it is cheap to store and index.
- Generate at a high rate, millions per second across the fleet, with room to grow.

Non-functional:

- Available. Id generation must not become a single point of failure.
- Monotonic enough. Ids from one machine never go backwards.
- Predictable size. The layout is fixed so consumers can parse it.
- Not guessable where it matters. An id in a URL should not reveal how many records exist.

Scale, as a worked example (all illustrative): a system mints a million ids per second at peak. A 64-bit space holds about 18 quintillion values, so at a million a second it lasts for longer than the company will. That headroom is why a 64-bit Snowflake id is preferred over a 128-bit random one where the storage saving matters.

## The API

The generator is usually a library, and its whole public face is one call.

```
next_id() -> id
```

When other services need ids and cannot run the library, or you want to batch, a small internal service exposes the same:

```http
GET /v1/ids?count=1000
```

```json
{ "ids": ["1h7f9a0m3q8x", "1h7f9a0m3q8y", "1h7f9a0m3q8z"] }
```

Whether the id is returned as an integer or a string is a choice. A 64-bit integer is compact but does not survive JavaScript's number type without care, so a JSON API often returns the same value as a string to avoid precision loss, and stores it as an integer in the database where the database type is exact.

## The data model

The Snowflake layout is the one to know, because it is the smallest scheme that is both unique across machines and time-ordered. It packs three fields into one 64-bit integer.

```
1 bit  sign (always 0, so the value stays positive)
41 bit timestamp in milliseconds since a custom epoch   (~69 years)
10 bit machine id                                        (1024 machines)
12 bit sequence per machine, per millisecond             (4096 ids/ms)
```

The timestamp sits high in the number, so a larger time is a larger id, which is the property that makes sorting by id sort by time. The machine id is what keeps two machines from minting the same value in the same millisecond, and the sequence is what keeps one machine from minting the same value twice inside a millisecond. At 4096 ids per millisecond per machine, one machine produces about 4 million ids a second, and the fleet of 1024 machines produces about 4 billion a second, well above any real rate.

The three alternatives trade differently:

- A [[uuid|UUID]] (RFC 4122) is 128 bits, needs no coordination at all because it is nearly all randomness, and does not sort by time; the time-based versions exist but the common random one is for uniqueness, not order.
- A database ticket server hands out batches of counter values that each machine caches and dispenses, which is simple and exact and makes the ticket server a shared dependency.
- A per-machine counter with a range table, such as allocating each machine a block of numbers from a shared row, is the same idea at the database layer.

## The high-level design

The generator has three inputs and combines them.

:::figure[clock-sources]

1. Each machine is given a machine id when it starts. The id is claimed from a coordination service such as a small consensus group or a lock table, and released when the machine goes away.
2. The machine reads the current time from a clock that does not step backwards for the purpose of the id.
3. It keeps the last timestamp it used and a sequence counter. On each call it takes the current millisecond; if it is the same as the last, it increments the sequence; if it is newer, it resets the sequence to zero.
4. It packs the epoch-relative timestamp, the machine id, and the sequence into the 64-bit value and returns it.

The machine id assignment is the piece that needs care, because a duplicate machine id is the one failure the rest of the scheme cannot repair: two machines with the same id and the same clock produce the same ids. The claim must be atomic and exclusive, and it must have a lease so a dead machine's id is freed and not handed out twice while its old holder might still be alive.

## Scaling and the hard part

The hard part is the clock, and the second hard part is the machine id.

**The clock can go backwards.** A [[wall clock|wall clock]] is corrected by NTP and can jump back a few milliseconds. If the generator trusts it blindly, a jump back means it reuses timestamps it already used, and with the same sequence it mints duplicate ids. Snowflake handles this by remembering the last timestamp it issued. If the current time is less than or equal to the last, it does not take a fresh timestamp; it keeps the last one and grows the sequence, or it spins until the clock catches up when the backward jump is larger than the sequence can cover. The cost is a short pause in a rare case, which is far better than a duplicate.

**The machine id is finite.** Ten bits cap the fleet at 1024 machines, which a container scheduler can exceed if every short-lived pod claims an id. The fixes are to assign the id from the host rather than the process (so a redeploy reuses it), to lease ids with a time to live and reclaim them, and to widen the field or move to a layout with a namespace when the fleet genuinely needs more than 1024 writers.

**The sequence can overflow within a millisecond.** If one machine is asked for more than 4096 ids in one millisecond, the sequence wraps. The generator waits for the next millisecond rather than wrapping, so the id stays unique and the cost is a tiny stall that bounds the per-machine rate at about 4 million a second, which is the design limit and not a bug.

**Reading a clock has a cost.** Calling the system clock for every id is fine, but some generators take the clock once per batch and derive the rest from the sequence, which keeps the call off the hot path. The trade is a slightly coarser time resolution for a cheaper call.

## Failure modes

- **The clock steps back.** The generator holds or grows the sequence instead of reusing a timestamp, so no duplicate is made. A large backjump pauses generation briefly.
- **A duplicate machine id.** Two machines claim the same id and produce colliding ids. The claim is atomic and leased, and a monitor alerts when an id is seen twice, because that is the only signal that this happened.
- **A restart that forgets the last timestamp.** A process that restarts and resets to a fresh epoch could reissue recent ids. The epoch is durable, and a restart reloads the last issued timestamp from disk or refuses to start until it is safe.
- **Sequence exhaustion in a millisecond.** The generator waits for the next millisecond rather than wrapping, so it stays unique and caps its own rate.
- **The machine id table is down.** A new machine cannot claim an id, so it fails to start rather than guessing one. Failing to start is safe; guessing an id is not.
- **Enumeration.** Sequential ids let anyone see how many records exist and guess the next one. An id in a public URL should be opaque, so the internal id is not the public id, or the id is scrambled before it is shown.

## Trade-offs

The first trade is size against coordination. A 128-bit random UUID needs no coordination and no clock and cannot be mistaken for another, and it is twice the storage and does not sort by time. A 64-bit Snowflake needs a machine id and a clock you trust and fits in an integer that indexes well. The larger the id, the less you have to coordinate, and the more every row and every index pays.

The second trade is order against secrecy. A time-ordered id is a gift to the database, because new rows append to the end of the index instead of scattering through it, and it is also a hint: the id leaks the creation time and, if it is sequential, the volume. Making it opaque costs the sortability or costs a separate public id.

The third trade is a local generator against a central one. A local generator has no shared dependency and a fleet of them must agree on distinct machine ids, which is the coordination you kept. A central ticket server is simple and exact and makes every id request wait on one service. The local generator buys availability at the price of the machine-id assignment.

The alternative I did not pick is a plain database auto-increment column. It is the simplest thing that works on one database, it gives a nice short sequential id, and it cannot span two databases without either a shared sequence, which is the central dependency again, or gaps and collisions.

## Where this leads

The generator is module 32, Algorithms and data structures, for the bit packing and the monotonic counter; module 37, Databases and data modeling, for the id as a primary key and the reason a sortable key keeps an index append-only; and module 38, Distributed systems, for the machine-id assignment, the clock that can step, and the coordination that keeps two writers from choosing the same name.
