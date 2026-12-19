---
title: Design a distributed cache
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 1, 2020
  - Redis Documentation, "Redis Cluster specification", 2024
  - Amazon, "ElastiCache for Redis", AWS Documentation, 2024
---

A [[distributed cache]] serves hot reads from a sharded, replicated in-memory layer, so the database is not hit for the same value a thousand times a second. One machine's RAM is finite, so the cache is spread across many nodes. That raises the real problems: which node holds a key, what happens when a node dies, and how a stale entry is refreshed.

:::hurry[In a hurry]
A distributed cache serves hot reads from a sharded, replicated in-memory layer. A read checks the cache before the database, returns a hit, and on a miss reads the database and stores the value with a time to live. Keys are hashed to shards so the cache scales past one machine, and each shard is replicated so a node loss fails over instead of emptying the cache. The hard problems are three. A hot key that expires makes thousands of callers rebuild it at once, so the rebuild takes a lock and the miss wave does not reach the database. A single hot key lands on one shard, so it is replicated or fronted by a local cache. And a write deletes the key rather than updating it, with a refill carrying the version it read, so a reader that loaded the old value cannot restore it after a writer invalidated it. The trade-off is that a cache is never the source of truth, so a lost entry is a slowdown, never data loss.
:::

:::plain[In plain terms]
A cache keeps the values people ask for most in fast memory, so the slow database is asked less. One machine cannot hold everything, so the cache is split across many machines. The hard parts are routing a key to the right machine, surviving a machine's death, and deciding when a cached value is too old.
:::

## Requirements

- `get(key)` and `set(key, value, ttl)` in microseconds.
- Scale capacity and throughput by adding nodes.
- Survive a node loss without a stampede to the database.
- Evict entries when memory fills, by a policy such as [[LRU]].
- Support invalidation, so a changed value is removed or refreshed.

Below the line: atomic counters, sorted sets, and [[pub/sub]] for small shared state. The cache is not the source of truth, so a lost entry is a performance problem, never a data-loss one. The database must survive the cache being empty.

## Core entities

- **Entry:** `key -> value` with a time to live, held in memory.
- **Shard:** a node owning a slice of the key space, reached by hash slot.
- **Replica:** a copy of a shard, promoted when its primary dies.
- **Eviction policy:** the rule that decides which entry to drop when memory fills.

## API

```text
get(key) -> value | miss
set(key, value, ttl)
del(key)
```

```text
GET  /cache/{key}
SET  /cache/{key}  { "value": ..., "ttl": 300 }
```

The get is the hot path and must not block. The set carries a ttl, so a forgotten key expires rather than living forever.

## High-level design


:::beginner[Like I'm new]
A distributed cache is a fast, shared store of values that are read often, kept in memory and spread across many machines. The database is the slow, permanent source of the data; the cache sits in front of it and answers the common reads so the database is asked far less.

A read goes to the cache first. If the value is there, that is a hit and the database is never touched. If it is not, that is a miss: the reader fetches the value from the database and leaves a copy in the cache, with a timer so the copy is eventually refreshed. The keys are spread across the machines by hashing, so the cache can grow by adding machines, and each machine's keys are copied to another so a lost machine fails over instead of losing its share.

The difficulties are all about keeping it honest. When a very popular value expires, many readers miss at once and all try to rebuild it, so one of them takes a lock and the rest wait. When a value changes, the cached copy is deleted rather than overwritten, and a refill carries a marker of which version it read, so a slow reader cannot put back an old value after the change. And since the cache can always be rebuilt from the database, losing it is only a slowdown, never lost data. Think of a notice board outside an office that holds the answers people ask for most, refreshed from the records inside. The one idea to carry: answer from memory, refill on a miss, and never treat the copy as the truth.
:::
1. The application checks the cache before the database, the [[cache-aside]] pattern.
2. The key is hashed to a shard with [[consistent hashing]], so a node join moves little data.
3. A hit returns immediately; a miss reads the database and writes the value back with a ttl.
4. Each shard has a replica, so a node loss fails over without emptying the cache.
5. A write to the database invalidates the matching key, so the next read refills it.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Three problems decide the design. Routing: [[consistent hashing]] maps a key to a shard and moves only a slice on change. Stampede: when a hot key expires, many callers rebuild it at once, so a rebuild takes a lock. Hot key: one key taking the fleet's traffic lands on one shard, so it is replicated or fronted by a local cache. Invalidation is the hard half: a read can load the old value and fill the cache just after a writer deleted the key, so the stale value stays until its ttl. A versioned refill closes that gap: the refill carries the version it read, and an empty key is filled only if that version is the current one.

## Check yourself

:::check[Why does a versioned refill close the invalidation gap?]
A reader can load the old value and fill the cache just after a writer deleted the key, so the stale value survives to its TTL. The refill carries the version it read, and an empty key is filled only if that version is still current.
:::
