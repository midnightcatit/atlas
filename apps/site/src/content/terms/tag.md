---
tier: working
domain: memory and caches
related: [cache, cache line, index, tlb]
last_reviewed: 2026-12-18
---

The top bits of an address, stored with a cached line and compared on every access to confirm the right block is present.

## In plain terms

:::plain[In plain terms]
A cache is smaller than main memory, so each slot in it can hold a block from many different addresses. To know which address a slot currently holds, the cache stores a tag next to the data. The tag is the high part of the address not used to pick the slot. On every access the cache compares the tag of the stored line with the tag of the requested address; a match is a hit and a mismatch is a miss.
:::

## A concrete example

A 32 KB cache with 64-byte lines and 64 sets divides a 40-bit [[physical address]] into a 6-bit offset for the byte inside the line, a 6-bit set index to choose the slot, and the remaining 28 bits as the tag. Two addresses that differ only in their high bits share a set, and the tag is what tells them apart. If the tag does not match, the cache fetches the line from a lower level.

## Where you meet it

You meet tags in the design of every CPU cache and in the [[memory hierarchy]] chapter of computer architecture. The same idea appears in a [[TLB]], which tags entries by address space, and in content-addressed stores. A cache reads its tag array first on every load, so it sits on the critical path of memory performance.

## Related terms

- [[cache]]
- [[cache line]]
- [[index]]
- [[tlb]]

## Used in

- [The memory hierarchy](/foundations/memory-hierarchy)
