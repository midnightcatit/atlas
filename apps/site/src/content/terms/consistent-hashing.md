---
tier: working
domain: distributed systems
kind: mechanism
related: [hash function, virtual node, distributed cache, key-value store]
last_reviewed: 2026-12-18
---

Hashing keys and nodes onto a ring so adding or removing a node moves only a share of the keys, not almost all of them.

## In plain terms

:::plain[In plain terms]
[[Consistent hashing]] places both the keys and the servers on the same circle. A key belongs to the first server you meet going clockwise from it. Add or remove a server and only the keys in the arc it takes over move to a new home, one share out of however many servers there are, rather than almost every key as a simple modulo would force.
:::

## A concrete example

Four servers split the ring into four arcs, each holding about a quarter of the keys. Add a fifth server and it takes over the arc just before it, so roughly one sixth of the keys move from their old server to the new one. A plain modulo hash, by contrast, would send about four fifths of all keys to different servers the instant the count changed, which would empty every cache at once. Many small [[virtual node|virtual nodes]] per server even out the arcs.

## Where you meet it

You meet consistent hashing in distributed caches like a Memcached or [[Redis]] ring, in the partitioning of Amazon DynamoDB and Cassandra, and in some load balancers and CDNs that route a key to a fixed backend. It is what lets a cache cluster grow or shrink without a stampede of misses, and it is the reason a [[key-value store]] can rebalance gently when a node is added or lost.

## Related terms

- [[hash function]]
- [[virtual node]]
- [[distributed cache]]
- [[key-value store]]

## Used in

- [Consistent hashing](/design/consistent-hashing)
- [Design a distributed cache](/design/distributed-cache)
- [Design a key-value store](/design/key-value-store)
- [44 Distributed systems](/software/distributed-systems)
