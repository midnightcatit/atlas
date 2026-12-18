---
tier: working
domain: algorithms and data structures
kind: structure
related: [hash table, hash function, collision, load factor]
last_reviewed: 2026-12-18
---

One slot of a hash table. A bucket can hold a single entry or a short chain when two keys hash to it.

## In plain terms

:::plain[In plain terms]
A bucket is one slot in a hashed collection. A good hash spreads the keys evenly across the buckets, and when two keys land in the same one, that is a collision. The collection handles it by letting the bucket hold a short chain of entries and searching the chain, or by stepping along to the next free slot. Either way, the bucket is the unit the lookup checks.
:::

## A concrete example

A table with 1,024 buckets holding 700 keys has a [[load factor]] of about 0.68. With a decent hash, most buckets hold zero or one entry and only a few hold two, so a lookup usually checks one place. Grow the same table to 1,400 keys without resizing and the load factor passes 1.3, chains lengthen, and the average lookup slows. That is why a table resizes once the load factor crosses a threshold, often near 0.75.

## Where you meet it

You meet buckets in the [[hash table]] behind every language's dictionary and `map`: Python's `dict`, Java's `HashMap`, Go's `map`, and the hash index inside a database. A [[hash function]] decides the bucket, and the bucket decides how long a lookup takes in the worst case. The same idea appears in a Bloom filter, where each bucket is a single bit rather than a chain.

## Related terms

- [[hash table]]
- [[hash function]]
- [[collision]]
- [[load factor]]

## Used in

- [38 Algorithms and data structures](/software/algorithms-and-data-structures)
