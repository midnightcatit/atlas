---
tier: deep
domain: memory and caches
kind: concept
related: [cache-line, cache, atomic, data-race]
references:
  - Ulrich Drepper, "What Every Programmer Should Know About Memory", 2007
  - Anthony Williams, C++ Concurrency in Action
last_reviewed: 2026-12-18
---

When two threads write different variables that happen to sit on the same [[cache line]], so each write slows the other down.

## In plain terms

:::plain[In plain terms]
Two threads each update their own separate counter, so in principle they never touch the same data. But if the two counters sit close together in memory, on the same 64-byte cache line, the hardware treats them as one unit. Every time one thread writes, the other core's copy of that line is invalidated, so it fetches the line back before it can write. The two threads are not sharing data, yet they fight over the line.
:::

## The idea, more precisely

Coherence works at [[cache line]] granularity, not variable granularity. When one core writes a line, the protocol invalidates it in every other core's cache, so a later access by another core must fetch it again. That is correct and necessary, but it means two logically independent variables on one line are coupled by the hardware. The result is a stream of cache-line transfers between cores, and since a cross-core transfer costs on the order of 100 cycles, a loop that should be pure register work becomes dominated by coherence traffic. The fix is padding: place each hot variable on its own line.

## A concrete example

Two threads each run a loop incrementing a counter one hundred million times. If the counters are adjacent fields in one struct, they share a line and every increment of one invalidates the other, so the two threads each spend most of their time fetching the line, and the loop takes tens of seconds. Pad each counter to 64 bytes, so the two sit on different lines, and the same loop finishes in about a second, a tenfold or larger speedup from adding padding and changing nothing else. In Java, `@Contended` does this for you; in C, a `char pad[64]`.

## Where you meet it

You meet [[false sharing]] in any multi-threaded program with per-thread accumulators, common in a parallel reduction, a worker pool or a thread-local histogram. The Java runtime added `@Contended` after engineers hit it in the fork-join pool, and the Linux kernel uses cache-line alignment on hot per-CPU variables. You also meet it in profilers: a run that reports a huge count of coherence transfers but no obvious shared data is a strong sign of false sharing, worse on a multi-socket machine.

## What people get wrong

False sharing is not a [[data race]], and it is not a correctness bug at all: the program produces the right answer, just slowly. That distinction matters, because a data race is [[undefined behaviour]] in C, C++ and Rust, while false sharing is only a performance problem, cured by layout. People also think it only happens when threads read and write the same variable, when different variables on one line are enough, and they assume the compiler will fix it.

## The first principle

False sharing exists because the cache, not the variable, is the unit the hardware coordinates. The machine cannot know that two bytes are logically separate; it only knows a line was written and must be kept coherent, so it invalidates the whole line. A performance cost can come from the layout of data, not just its access pattern, and two pieces of data are as good as shared if they are close enough for the hardware to treat them together.

## Related terms

- [[cache line]]
- [[cache]]
- [[atomic]]
- [[data race]]

## Used in

- [Concurrency and the memory model](/systems/concurrency-and-memory-model)
- [The memory hierarchy](/foundations/memory-hierarchy)
- [Lock-free data structures](/low-latency/lock-free-ring-buffer)
