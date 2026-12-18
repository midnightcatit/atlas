---
tier: working
domain: memory and caches
kind: concept
related: [cache, memory hierarchy, cache miss, page cache]
last_reviewed: 2026-12-18
---

The slice of memory a program is actively using over a short window of time. When it outgrows a cache level, that level stops helping.

## In plain terms

:::plain[In plain terms]
The working set is the part of a program's memory it is actually using over a short period, rather than everything it has allocated. It is what a cache needs to hold for the program to run fast. If the working set fits in a cache level most accesses hit; if it is larger, the cache keeps evicting data before it is reused and stops helping, however big the cache is.
:::

## A concrete example

A program processes a 4 MB table repeatedly and a 4 GB file once. The 4 MB table is its true working set and fits in the L3 cache, so repeat passes over it are fast. When the working set grows past the cache, say to 64 MB against a 32 MB L3, each pass evicts data the next pass needs and the hit rate collapses. Reordering the loops so data is reused before eviction restores the speed.

## Where you meet it

You meet the working set in performance tuning, in the design of databases and caches, and in the operating system's choice of which pages to keep in memory. Profilers show cache hit rates and misses, and a hot loop rewritten for better locality is a common way to make code several times faster.

## Related terms

- [[cache]]
- [[memory hierarchy]]
- [[cache miss]]
- [[page cache]]

## Used in

- [The memory hierarchy](/foundations/memory-hierarchy)
- [Virtual memory](/foundations/virtual-memory)
