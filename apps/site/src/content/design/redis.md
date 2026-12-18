---
title: How Redis works
last_reviewed: 2026-12-15
references:
  - Redis documentation, redis.io/docs
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, 2020
---

[[Redis]] is an in-memory data structure server. It answers one command at a time from RAM, which is why a read is microseconds, and it adds durability and replication on top of that single fast path. It is the counter store behind a [[rate limiter]], the timeline behind a feed, and the cache in front of a database.

:::plain[In plain terms]
Redis keeps data in memory and answers commands from there, so a read is fast. It is more than a cache: it has lists, sets, and sorted sets, and it can save to disk and copy itself to another machine.
:::

## Requirements

### Above the line

- Store a value under a key and answer read and write commands from memory.
- Support real data structures, not just opaque bytes.
- Serve commands with predictable low latency, so a caller can put it on a hot path.

### Below the line

- Persist to disk, so a restart does not lose the whole dataset.
- Replicate to a second node for durability, and shard across many for capacity.

## Core entities

- **Key:** the name a value is stored under, unique in the keyspace.
- **Value:** a string, hash, list, set, sorted set, or stream, with its own commands.
- **TTL:** an optional expiry per key, so idle data falls away on its own.

## API

Redis speaks RESP, its serialization protocol, over one connection. A normal client sends each command as an array of length-prefixed bulk strings; the server also accepts a plain inline form. The examples below show command syntax, not the wire framing.

```text
SET   session:42 "abc"       # a string
HSET  rl:bucket tokens 412   # a hash field
ZADD  feed:42 1733212860 p1  # a sorted set by score
EXPIRE session:42 3600       # a TTL, in seconds
```

The client multiplexes commands over one connection, and [[pipelining]] or a Lua script reduces round trips. A read-modify-write is one command or one script, never three calls the server can interleave.

## High-level design

A client sends a command; the server runs it and replies.

1. The connection is accepted and the command parsed.
2. The command runs on the single thread, reading or writing the data structure in memory.
3. The reply is sent back over the same connection.
4. In the background, the server writes a snapshot or appends to a log, and streams changes to any replica.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The single thread is the whole design. One command runs at a time, so each command is atomic and needs no locks, which is why a rate limiter can trust a refill-and-take script. Durability is a choice: a snapshot (RDB) is compact, and an append-only log (AOF) with the default `appendfsync everysec` loses at most about a second, while `appendfsync no` can lose more. [[replication|Replication]] is asynchronous, so a replica can lag; `WAIT` reduces the risk of losing the last writes on failover but does not remove it, since promoting a replica is best effort. Clustering shards by hash slot, but one key still lives on one shard, so a single hot key is still one thread's problem.

## Check yourself

:::check[Why is a single thread the design, and what does it buy?]
One command runs at a time, so each command is atomic and needs no locks, which is why a refill-and-take script can be trusted. It also means one hot key is still one thread's problem, and durability is a choice between a snapshot and an append-only log.
:::
