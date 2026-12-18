---
tier: deep
domain: operating systems
kind: mechanism
related: [page, virtual-memory, page-table, huge-page]
references:
  - Tanenbaum and Bos, Modern Operating Systems
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
last_reviewed: 2026-12-18
---

Translation lookaside buffer: a small cache of recent address translations, so most memory access skips the [[page table]].

## In plain terms

:::plain[In plain terms]
Every memory access has to be translated from a [[virtual address]] to a physical one, and doing that lookup in the page table on every access would be far too slow. So the CPU keeps a small cache of the translations it used most recently, called the [[TLB]]. If the page you want is in the cache, the translation is instant. If not, the hardware has to walk the page table, which costs several extra memory accesses. It is a cache for addresses, beside the cache for data.
:::

## The idea, more precisely

The TLB is a small, fully or set-associative cache that maps virtual page numbers to physical frame numbers, plus permission bits. On a hit, translation is a few cycles, overlapped with the cache lookup. On a miss, the hardware performs a [[page walk]], reading the [[page table]] level by level, which on a modern four-level table can take up to four memory accesses, each itself a possible cache miss. A single TLB miss can therefore cost tens to hundreds of cycles. Its reach is the entries times the page size, so a few thousand entries at 4 KB covers only a few megabytes, which is why huge pages matter.

## A concrete example

A typical core has about 64 L1 TLB entries for data and a shared L2 TLB of about 1,500 entries. At 4 KB per page the 1,500 entries cover about 6 MB, so a program whose hot data spans 100 MB misses the L2 TLB constantly, and each miss sends the hardware to the page table. Switch those pages to 2 MB huge pages and the same 1,500 entries cover about 3 GB, so the working set now fits and the misses mostly vanish, often worth 10 to 30 percent on a memory-heavy workload. Databases and JVMs offer huge-page modes for this reason.

## Where you meet it

You meet the TLB in the performance counters: `perf stat` reports `dTLB-load-misses`, and a high rate is a clear sign the working set has outgrown the TLB coverage. You meet it in the kernel's choice to use transparent huge pages, and in tuning advice to enable them for a JVM or a database. In a [[virtual machine]] there is an extra layer, since the guest's page table and the host's are both walked, which is why hardware added nested paging.

## What people get wrong

People confuse a TLB miss with a [[page fault]]. A TLB miss is normal and cheap: the translation exists, it just was not cached, and the hardware walks the table. A page fault is expensive: the translation does not exist or the page is not in memory, and the kernel has to run. Others assume the TLB is large, when it holds only a few thousand entries. And a TLB is not the page table, which is the full mapping.

## The first principle

The TLB exists because translation has to happen on every access, so it must be as cheap as the access itself. Reading a multi-level page table in memory for every load would multiply the cost of every instruction. The fix is the same one used everywhere: cache the answers you have already computed, because address use is not uniform and the same pages are touched again and again. An indirection can be made cheap by caching the result.

## Related terms

- [[page]]
- [[virtual memory]]
- [[page table]]
- [[huge page]]

## Used in

- [Virtual memory](/foundations/virtual-memory)
- [The operating system](/systems/operating-system)
- [NUMA, memory pools, and allocation-free paths](/low-latency/numa-and-memory-pools)
