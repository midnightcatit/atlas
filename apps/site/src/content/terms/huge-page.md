---
tier: working
domain: operating systems
kind: concept
related: [tlb, page, tlb reach, madvise]
last_reviewed: 2026-12-18
---

A much larger page, such as 2 MiB or 1 GiB, that lets one [[TLB]] entry cover far more memory.

## In plain terms

:::plain[In plain terms]
A much larger memory page, such as two megabytes or one gigabyte, so a single translation entry covers far more of memory than the usual four kilobytes. That cuts the number of translations the processor has to do and the misses that come with them. The cost is coarser handling: memory is managed in bigger lumps, so a little is wasted at the edges.
:::

## A concrete example

A 2 MiB [[huge page]] covers 512 times the memory of a 4 KiB page, so a translation cache that held a few megabytes of reach now holds gigabytes. A database or a low-latency process asks the kernel for huge pages, on Linux with `madvise` or through `hugetlbfs`, and pays for one translation instead of 512 over the same region. Each avoided translation miss saves a few hundred cycles, which adds up when the hot path touches a lot of memory.

## Where you meet it

You meet huge pages in databases, in virtual machines, and in latency-sensitive processes that keep a large working set in memory, where translation misses would otherwise cost real time. The Linux kernel has both explicit huge pages, which a program requests, and transparent ones, which it promotes on its own. They are one answer to the same problem the [[tlb]] poses: the reach of the translation cache is limited, and larger pages stretch it.

## Related terms

- [[tlb]]
- [[page]]
- [[tlb reach]]
- [[madvise]]

## Used in

- [13 Virtual memory](/foundations/virtual-memory)
- [24 NUMA, memory pools, and allocation-free paths](/low-latency/numa-and-memory-pools)
