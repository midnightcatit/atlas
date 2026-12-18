---
tier: working
domain: hardware
kind: concept
related: [pipeline stall, memory hierarchy, cache miss, out of order]
last_reviewed: 2026-12-18
---

A cycle or cycles in which the core can do no useful work, often because it is waiting on a value from a slower level of memory.

## In plain terms

:::plain[In plain terms]
A stall is a moment when the processor has nothing useful to do. It happens when an instruction needs a value that is not ready yet, most often because a load has to come from a level of memory slower than the registers. The core waits, and that time is lost. Reducing stalls, by keeping data in cache or by finding other work to do, is a central goal of performance work.
:::

## A concrete example

A program that reads elements scattered across a 1 GB array misses the cache often. A load that misses all the way to main memory costs about 200 to 300 cycles, while a register access costs under one. If a loop makes a memory miss every few instructions and cannot find other work, the core runs at a fraction of its speed. Sorting the data so the loop touches memory in order turns many misses into a few.

## Where you meet it

You meet stalls in the performance counters a profiler shows, in the stalled-cycles metric of tools such as [[perf|perf]] and VTune, and in the analysis behind a slow program. Databases, game engines and numerical code are all shaped by avoiding them. The whole [[memory hierarchy]], from cache to prefetcher, exists to reduce stalls.

## Related terms

- [[pipeline stall]]
- [[memory hierarchy]]
- [[cache miss]]
- [[out of order]]

## Used in

- [The memory hierarchy](/foundations/memory-hierarchy)
