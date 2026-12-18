---
tier: deep
domain: memory and caches
kind: mechanism
related: [cache-line, cache-hit, cache-miss, working-set]
references:
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
  - Ulrich Drepper, "What Every Programmer Should Know About Memory", 2007
last_reviewed: 2026-12-18
---

A small, fast memory that holds recently used data close to the CPU, so most reads avoid slow main memory.

## In plain terms

:::plain[In plain terms]
Main memory is huge but slow and the CPU is fast, so waiting on memory wastes most of the processor's time. A cache is a small copy of the data you used most recently, kept right next to the CPU. Before going to memory the CPU checks the cache, and if the data is there it is served in a fraction of the time. It works because programs tend to reuse the same data and touch nearby bytes, so a small copy catches most reads.
:::

## The idea, more precisely

A cache divides memory into fixed blocks called [[cache line|cache lines]] and keeps the recently used ones in a small, fast store, itself split into levels, typically L1, L2 and L3, each larger and slower. A read is looked up by splitting the address into tag and index: the index selects a set, and the tag confirms the right line is present. A hit returns in a few cycles; a miss walks down to the next level or to DRAM. Because a miss is so much more expensive than a hit, the design is judged by hit rate, which depends on locality: temporal locality is reusing a value soon, spatial locality is using data near what you just touched.

## A concrete example

A typical Intel core has a 32 KB L1 load in about 4 cycles, a 256 KB to 1 MB L2 in about 12 cycles, a shared L3 of tens of megabytes in about 40 cycles, and main memory in about 200 cycles. If a loop touches one array of 16 million integers in order, each 64-byte line brings 16 integers and the loop misses every 16 accesses, so it runs near memory bandwidth. Reverse the loop to stride by a full line and it misses on every access, and the same loop runs several times slower.

## Where you meet it

You meet caches in the spec sheet of every CPU and in the profiler every time a hot loop is memory-bound. The idea is everywhere once you look: the operating system's [[page cache]] keeps recently read file data, a [[CDN]] keeps copies of content near the user, a database keeps a buffer pool of hot pages, and [[Redis]] is a cache in front of a slower store. The names differ but the shape is identical: a small fast copy of a larger slow thing.

## What people get wrong

A cache is not transparent to performance, and code that ignores it can be an order of magnitude slower than code that respects it. People also conflate the CPU cache with the kernel page cache or an application cache, which are different layers. And a bigger cache is not always better: past a point the extra ways add comparators and latency. People blame the compiler for a slow loop when the real cause is the [[working set]] no longer fitting.
## The first principle

A cache exists because memory is slower than the processor and the gap keeps widening, so a fast machine must not depend on memory for most of its operands. The bet is that access is not uniform: a value used once is likely used again, and a value is likely to be used near its neighbours. The cache cashes that bet automatically, and it is why optimizing a program is so often about the memory access pattern rather than the instruction count.

## Related terms

- [[cache line]]
- [[cache hit]]
- [[cache miss]]
- [[working set]]

## Used in

- [The memory hierarchy](/foundations/memory-hierarchy)
- [Performance engineering](/systems/performance-engineering)
