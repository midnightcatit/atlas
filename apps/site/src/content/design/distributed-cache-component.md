---
title: How a distributed cache works
last_reviewed: 2026-12-16
references:
  - Redis documentation, redis.io/docs
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Amazon ElastiCache, Google Cloud Memorystore, and Azure Cache for Redis documentation
---

A [[distributed cache]] spreads the same idea as a single-node cache, hot data in memory, across many machines, so capacity and read throughput grow with the fleet. It takes the read spike off a database and answers from a node near the caller.

:::hurry[In a hurry]
A distributed cache keeps hot data in memory across many nodes, so capacity and read throughput grow past one machine. Each key is hashed to one node, so a read that hits it never touches disk, and [[consistent hashing]] is what keeps a node join or loss from reshuffling every key. Each shard keeps a replica, so one lost node is not a lost slice. The cache runs [[cache-aside]]: the app reads the cache, and on a miss reads the database and fills the entry, which fails safe because the cache holds no source of truth. The failure that bites is a stampede: a cold or lost shard, or a hot key, sends every miss to the origin at once, and the origin, sized for a fraction of the real read volume, falls over. So a lock on the miss, [[stale-while-revalidate]], or request coalescing stands in front of it. The hot key is the one thing the hash cannot fix, since whatever the function the key lands on one shard, so it is split or cached separately.
:::

:::plain[In plain terms]
One machine's memory runs out. A distributed cache puts hot data in memory across many machines, so you cache far more and serve far more reads, and each key lives on one machine chosen by a hash.
:::

## Requirements

### Above the line

- Serve a key's value from memory across a fleet, not one node.
- Scale capacity and read throughput by adding nodes.
- Return a miss cheaply, so a stampede does not hit the origin.

### Below the line

- Shard the key space and rebalance it as nodes join or leave.
- Replicate each shard, so a lost node is not a lost slice.
- Evict by a policy when memory is full, and invalidate a stale entry.

## Core entities

- **Key:** the name a value is stored under, hashed to pick a node.
- **Shard:** one node's slice of the key space.
- **Entry:** a value with an optional TTL and an eviction priority.
- **Replica:** a second copy of a shard, for failover.

## API

A caller does not talk to a node directly: a client library or a proxy hashes the key and picks the shard. The interface is the small set the single-node cache offers.

```text
GET  key            # read, returns the value or a miss
SET  key value EX 3600   # write with a TTL
DEL  key            # invalidate
```

The client library holds the shard map, so a miss is routed, not broadcast.

## High-level design


:::beginner[Like I'm new]
A distributed cache is a shared, fast place to keep data that is read often, spread across many machines so it can hold more and serve more than any single machine could. It sits in front of a slow database, and its whole job is to answer repeat reads without troubling the database.

The way it spreads out is by hashing each key to one machine, so a given key always lives on the same node and a read can go straight to it. The hashing is chosen so that when a machine is added or removed, only its own share of keys moves, rather than every key. Each machine keeps a backup of its keys on another, so losing one machine does not lose its slice of the cache; the traffic just shifts to the backup.

The usual way it is used is simple: look in the cache, and if the value is not there, read it from the database and put a copy in the cache for next time. The trouble comes when many readers miss at the same moment, which happens when a machine is lost or a very popular value expires: they all rush to the database at once, and it can be overwhelmed. So a single reader is allowed to rebuild while the others wait a moment, and a value that is too popular to fit on one machine is split up or kept in a few places. Think of a set of local libraries sharing books: a copy in each branch saves trips to the central archive, but if every branch asks at once, the archive is swamped. The one idea to carry: spread the keys, keep a backup, and stop every reader from rebuilding at once.
:::
1. The application asks the cache for a key.
2. A client library hashes the key and picks one node.
3. That node reads its shard from memory and replies, hit or miss.
4. The application fills a miss, and the node streams the write to its replica.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The shard map is the design. Hash the key so it lands on one node, and use [[consistent hashing]] so a node joining or leaving moves only its share. Keep a replica per shard so a lost node costs a copy, not the slice. Run the cache [[cache-aside]], and treat the origin as what the cache protects: a cold or lost shard misses for all its keys at once, so a lock on the miss, [[stale-while-revalidate]], or request coalescing stands between the fleet and a stampede. Watch the hot key, which stays on one shard whatever the hash, and an invalidation path so a value cannot go stale forever.

## Check yourself

:::check[Why does a distributed cache keep a replica per shard and a lock on the miss?]
A lost node would otherwise cost a whole slice of keys, and a cold or lost shard misses for all its keys at once. The replica covers the loss, and a lock on the miss or request coalescing stands between the fleet and a stampede.
:::
