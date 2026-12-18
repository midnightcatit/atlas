---
tier: working
domain: memory and caches
kind: concept
related: [cache hit, cache line, memory hierarchy, cache]
last_reviewed: 2026-12-18
---

A memory read that is not in the cache, so the CPU must wait for a slower level of memory.

## In plain terms

:::plain[In plain terms]
A cache miss is a read the cache cannot answer, so the processor has to go further away for the data and stall while it waits. A hit is served from the small, fast memory next to the core; a miss walks down to the next level or all the way to main memory. The cost is not small: the difference between a hit and a miss is tens to hundreds of cycles.
:::

## A concrete example

On a typical core an L1 hit costs about 4 cycles, an L2 hit about 12, a shared L3 about 40, and a trip to main memory about 200 cycles. In a loop over an array of 16 million integers, each 64-byte [[cache line]] carries 16 integers, so the loop misses once every 16 accesses and mostly streams. Read the same array while striding a full line at a time and every access misses, and the same loop runs several times slower for no change in the arithmetic.

## Where you meet it

You meet cache misses in profilers and tools like `perf` and Cachegrind, which report miss rates for a hot loop, and in the common advice to keep the working set small and access memory in order. The idea scales up: a web cache miss means a trip to the origin, and a database buffer miss means a read from disk. In each case the shape is the same, a small fast copy that sometimes does not hold what you asked for.

## Related terms

- [[cache hit]]
- [[cache line]]
- [[memory hierarchy]]
- [[cache]]

## Used in

- [12 The memory hierarchy](/foundations/memory-hierarchy)
- [38 Algorithms and data structures](/software/algorithms-and-data-structures)
