---
title: The Redis cache
last_reviewed: 2026-12-01
references:
  - Redis documentation, on data types and eviction
  - The cache-aside pattern, in any systems text
---

[[Redis]] is a [[key-value store]] that lives in memory, and it exists for one reason: a memory read is a hundred times faster than a database read. Put the hot data in Redis and the database stops being on the critical path for most requests. It is also, under the hood, one of the simplest systems you will meet: a [[hash table]], in one process, with a single-threaded event loop.

:::plain[In plain terms]
A cache is a small, fast copy of the data you use most, kept close by so you do not have to go to the slow store every time. Redis is that copy, held in RAM. When the data is there, the read is almost free. When it is not, you pay full price at the database and then put it in Redis for next time.
:::

## The data model

Redis is not just strings. The types are the point:

| Type | Use |
|------|-----|
| string | a cached JSON blob, a counter |
| hash | a session: many fields under one key |
| list | a simple queue, a recent-items feed |
| set | membership, unique visitors |
| sorted set | a leaderboard, a [[rate limiter]] by time |
| stream | an append-only log, a lightweight [[message queue]] |

Knowing which type maps to the problem is most of using Redis well.

## The API

```
GET  key           read a value
SET  key value EX 300   write, with a 5-minute expiry
INCR key           a counter, atomic
HSET session id field value   a session field
EXPIRE key 300     set or change a TTL
```

The two commands that matter most are `EXPIRE` and `INCR`. An expiry is what keeps a cache from growing forever, and `INCR` is atomic, which is what makes a rate limiter correct under concurrency.

## Cache-aside, the pattern

The common pattern is [[cache-aside]]: the app asks Redis first, and on a miss reads the database and writes the value back to Redis with a TTL. It is simple and it fails gracefully, because a Redis outage degrades to a slower path, not a broken one.

Two problems come with it. **Eviction**: memory is finite, so Redis drops keys by a policy (usually least recently used), and the hit rate quietly falls as the working set grows. **Staleness**: a write to the database can leave a stale copy in the cache until the TTL expires, which is why a write usually invalidates the key rather than updating it.

## Scaling and failure

Redis is single-threaded, so one instance uses one core and the way to scale is sharding: split keys across several instances by hash. That turns a cache into a small distributed system, with the same problem the [[load balancer]] had, [[consistent hashing]], deciding which instance owns a key.

The failure to design for is the **[[cache stampede]]**: the cache goes cold, every request misses at once, and the database is hit by the full load it was being shielded from. The fixes are a TTL with jitter so keys do not all expire together, and a lock so only one request refills a popular key.

## Where the time goes

A Redis read is a sub-millisecond network round trip plus a memory access: about 0.4 milliseconds in the journey, against a few milliseconds for the database. The win is not the instruction count, it is that you skipped a disk-backed query. It is module 12's cache idea, one level up the stack, and module 15's process and event loop underneath.
