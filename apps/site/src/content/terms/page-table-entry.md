---
tier: working
domain: operating systems
related: [page table, page, tlb, mmu]
last_reviewed: 2026-12-18
---

One row of the [[page table]]: the physical frame for a virtual page, with its permission and status bits.

## In plain terms

:::plain[In plain terms]
Memory is divided into fixed-size pages, and the hardware must know where each virtual page actually lives in physical memory. A [[page table entry|page table entry]] is the record that answers this: it holds the address of the physical frame plus a few bits saying whether the page is present, writable and so on. The page table is a large array of these entries, one per virtual page.
:::

## A concrete example

On a typical x86-64 machine with 4 KB pages, an entry is 64 bits. About 40 of those bits hold the physical frame number and the rest are flags. The [[present bit|present bit]] says the page is in memory, the [[dirty bit|dirty bit]] says it has been written since loading, and the [[accessed bit|accessed bit]] says it was read. Marking a page no-execute rewrites the flags in that one entry, and the hardware obeys from the next access.

## Where you meet it

You meet it in the memory management unit and in the [[TLB]] that caches entries, and you see its effects in pmap on macOS, in /proc/<pid>/pagemap on Linux, and in kernel traces of page faults. Every process has its own page table, and the cr3 register on x86 holds the address of the current one.

## Related terms

- [[page table]]
- [[page]]
- [[tlb]]
- [[mmu]]

## Used in

- [Virtual memory](/foundations/virtual-memory)
