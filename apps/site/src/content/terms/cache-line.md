---
tier: deep
domain: memory and caches
kind: mechanism
related: [cache, false-sharing, cache-miss]
references:
  - Ulrich Drepper, "What Every Programmer Should Know About Memory", 2007
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
last_reviewed: 2026-12-18
---

The fixed-size block of memory a cache moves and tracks, typically 64 bytes.

## In plain terms

:::plain[In plain terms]
A cache does not work in single bytes; it moves memory in fixed blocks, usually 64 bytes at a time. That block is the [[cache line]], and it is the smallest unit the cache can load, mark as present, or evict. Ask for one byte and you get the whole line, so the nearby values come along for free. It is why reading an array in order is fast: one miss brings a whole line of useful data and the next several reads hit.
:::

## The idea, more precisely

The line is the unit of both transfer and bookkeeping. The cache holds a tag, an index and a set of data bytes per line, and it tracks state at line granularity: whether the line is present, whether it is dirty, and which line to evict. Main memory is read in line-sized bursts, so a single 4-byte load from DRAM actually brings 64 bytes. That makes line size a trade: bigger lines bring more neighbours, better for sequential access, but waste bandwidth on sparse access and make a stray write cost more under [[false sharing]]. Most CPUs settled on 64 bytes because it matched the DRAM burst, and some use 128 bytes for streaming.

## A concrete example

A 64-byte line holds sixteen 32-bit integers, eight 64-bit pointers, or two 64-bit doubles. A loop summing 1,000,000 consecutive `int` values touches about 62,500 lines, and each miss brings 16 values the next 15 iterations reuse, so the loop is limited by memory bandwidth. Now walk the same array with a stride of 16 integers, so each access lands on a fresh line: every access is a miss and the loop fetches 62,500 lines to use one value from each, wasting 15 of every 16. Same data, same operations, a large multiple of the time.

## Where you meet it

You meet the cache line whenever you hear 64 bytes in a performance talk, whenever a struct is padded to avoid straddling a line, and whenever a profiler reports false sharing between two threads. A [[ring buffer]] aligns its slots to line boundaries so a producer and consumer on separate cores touch separate lines. A [[hash table]] pads its buckets to avoid two hot keys sharing a line. Intel, AMD and ARM cores all read 64-byte lines and the coherence protocol works at that granularity.

## What people get wrong

People think a cache line and a cache block are different things, but they are the same; block is the older term. Others assume a byte write touches only a byte, when a write marks the whole line dirty and can force the other cores to drop their copy, a cost that bites under [[false sharing]]. And a bigger line is not simply better: a 128-byte line halves the tags but doubles the wasted fetch on a random access.

## The first principle

A cache line exists because memory has a burst cost, and paying it once for a whole block is cheaper than paying per byte. DRAM delivers data in bursts aligned to a fixed width, and tracking presence at byte granularity would need a tag per byte, which no cache can afford. So the smallest movable, trackable unit is a block large enough to amortize the tag and match the burst. Both the transfer and the bookkeeping happen at a granularity chosen to amortize cost.

## Related terms

- [[cache]]
- [[false sharing]]
- [[cache miss]]

## Used in

- [The memory hierarchy](/foundations/memory-hierarchy)
- [Concurrency and the memory model](/systems/concurrency-and-memory-model)
