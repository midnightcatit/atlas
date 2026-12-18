---
tier: working
domain: algorithms and data structures
related: [bucket, hash function, collision, load factor]
last_reviewed: 2026-12-18
---

An array of buckets where a hash of the key picks the slot, so lookup is near constant time on average.

## In plain terms

:::plain[In plain terms]
A [[hash table]] is an array of buckets, and a hash of the key decides which bucket a key belongs in. Because the hash points straight at the slot, a lookup usually takes one check rather than a search. When two keys land in the same bucket, that is a collision, handled by letting the bucket hold a short chain or by stepping along to the next free slot. On average the lookup stays near constant time.
:::

## A concrete example

A table with 1,024 buckets can hold about 768 entries at a [[load factor]] of 0.75 before it resizes. At that load, a lookup checks one entry most of the time and two only occasionally, so it is effectively one step. Let the table fill to a load factor of 1.3 without resizing and chains lengthen, the average check count climbs, and the near-constant promise weakens. That is why a table doubles its size once the load factor crosses a threshold.

## Where you meet it

You meet the hash table in every language's dictionary, set, and map: Python's `dict`, Java's `HashMap`, Go's `map`, and the hash index inside a database. Each rests on a [[hash function]] and a bucket, and each resizes to keep the chains short. The structure is the default answer whenever a program needs to look up a value by a key in near constant time, which is very often, so it sits near the centre of practical programming.

## Related terms

- [[bucket]]
- [[hash function]]
- [[collision]]
- [[load factor]]

## Used in

- [38 Algorithms and data structures](/software/algorithms-and-data-structures)
