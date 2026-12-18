---
tier: working
domain: algorithms and data structures
kind: mechanism
related: [hash table, bucket, collision, load factor]
last_reviewed: 2026-12-18
---

A function that turns a key into a number, used to pick a slot in a [[hash table]]. The same key always gives the same number.

## In plain terms

:::plain[In plain terms]
A hash turns a key into a number. The same key always gives the same number, and different keys should spread out across the range rather than clustering. That number picks a slot in a table or a position in a filter, so a lookup becomes a short computation instead of a search. A hash that clusters is worse than one that spreads, even if it is faster to compute.
:::

## A concrete example

A simple function like FNV-1a turns the word "hello" into a fixed 32-bit value, the same every time. Feed it a million different keys and you want the results spread evenly over a million buckets, with only a few landing in the same place. A weak hash sends many keys to a few slots, and the lookup degenerates into walking a long chain. For security, a hash also needs [[collision resistance]], so no one can find two inputs that land together.

## Where you meet it

You meet hash functions in every dictionary and `map` in every language, in the [[hash function]] behind a cache key, and in a [[Bloom filter]] that tests membership with a few bits per item. Content-addressed storage names a file by the hash of its bytes, so identical files share one name. The same idea appears in cryptography, where the hash must be one-way as well as spread out, and a small change in the input must change the output completely.

## Related terms

- [[hash table]]
- [[bucket]]
- [[collision]]
- [[load factor]]

## Used in

- [38 Algorithms and data structures](/software/algorithms-and-data-structures)
- [45 Security and cryptography](/software/security-and-cryptography)
