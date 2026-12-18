---
tier: working
domain: operating systems
kind: mechanism
related: [virtual address, page, page table, tlb]
last_reviewed: 2026-12-18
---

An indirection layer where a program uses virtual addresses that the hardware maps to physical memory, so each process sees its own large, private space.

## In plain terms

:::plain[In plain terms]
[[Virtual memory]] is the trick that lets every program act as if it owns a large block of memory, even though the real memory is shared and limited. The program uses virtual addresses; the hardware and the operating system translate them to physical memory, or to a page on disk if the data is not in memory yet. This gives each process its own private space and lets programs be larger than the physical RAM.
:::

## A concrete example

A program allocates a 4 GB array on a laptop with 8 GB of RAM and other apps running. Only the pages it actually touches are backed by physical memory; the rest stay unmapped until used. When it touches a page not in memory a [[page fault]] brings it in, possibly writing another page out to disk. The program sees a flat 4 GB while the machine juggles a few hundred megabytes of it at a time.

## Where you meet it

You meet virtual memory on every general-purpose operating system: Linux, Windows, macOS. Its parts are the [[page table]], the [[TLB]] and the page fault handler, and you observe it in tools such as top, vmstat and the page file. Databases and runtimes manage it carefully, using huge pages or pinning to cut the cost of translation.

## Related terms

- [[virtual address]]
- [[page]]
- [[page table]]
- [[tlb]]

## Used in

- [Virtual memory](/foundations/virtual-memory)
- [The abstraction stack](/mental-model/the-abstraction-stack)
