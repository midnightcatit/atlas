---
tier: working
domain: hardware
kind: mechanism
related: [tlb, page table, virtual memory, page fault]
last_reviewed: 2026-12-18
---

Memory management unit: the part of the CPU that translates every [[virtual address]] to a physical one, using the [[TLB]] and the [[page table]].

## In plain terms

:::plain[In plain terms]
The part of the processor that turns every virtual address into a physical one. A program uses virtual addresses, which the hardware translates on each access, using a small cache of recent translations and, when that misses, a walk through the page table. Because every load and store passes through it, it has to be fast, and its cache is what makes translation almost free in the common case.
:::

## A concrete example

A load to address `0x7f2a_1b3c_0040` is split into a page number and an offset. The [[MMU]] checks its translation cache; on a hit it appends the offset to the known physical frame in a few cycles. On a miss it walks the page table, possibly several levels deep, costing a few extra memory reads, and if the page is not present it faults and hands control to the kernel, which loads the page and resumes the instruction.

## Where you meet it

You meet the MMU in the hardware behind every process's memory, and in the tools that show its effects: the translation cache, the page table, and the page-fault counter in a profiler. It is what lets each process see its own tidy address space while sharing one machine, and what lets the kernel move pages to disk without the program knowing. Its performance, above all the reach of its cache, shapes how a large program performs.

## Related terms

- [[tlb]]
- [[page table]]
- [[virtual memory]]
- [[page fault]]

## Used in

- [13 Virtual memory](/foundations/virtual-memory)
