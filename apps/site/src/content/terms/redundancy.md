---
tier: working
domain: cloud
kind: concept
related: [erasure coding, replication, durability, availability]
last_reviewed: 2026-12-18
---

Keeping more than one copy of data, or fragments that can rebuild it, so one failure does not lose it.

## In plain terms

:::plain[In plain terms]
Redundancy means not having a single copy of anything that matters. The data is stored or computed more than once, so when one copy or one machine fails, another can take over with no loss. The copies can be full duplicates, or pieces that can be reassembled, as in [[erasure coding|erasure coding]]. Redundancy is the raw material that availability and durability are built from.
:::

## A concrete example

A file stored three times across three machines survives any two of them failing. Stored instead as 6 data fragments and 3 parity fragments, the same file can be rebuilt from any 6 of the 9, which stores 1.5 times the original size rather than 3 times, a large saving at scale. A single-replica file survives nothing: when its one disk dies, the data is gone unless a backup exists elsewhere.

## Where you meet it

You meet redundancy in every storage and compute system: replicated databases, RAID arrays, S3 storing each object on several devices, and Kubernetes running several copies of a pod. Erasure coding is used in large object stores and in Ceph. Cloud regions and availability zones exist to give you a failure domain to spread copies across.

## Related terms

- [[erasure coding]]
- [[replication]]
- [[durability]]
- [[availability]]

## Used in

No module or design uses this term yet.
