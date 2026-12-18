---
tier: deep
domain: operating systems
kind: mechanism
related: [tlb, virtual-memory, page-fault, frame]
references:
  - Tanenbaum and Bos, Modern Operating Systems
  - Linux man pages, mmap(2) and madvise(2)
last_reviewed: 2026-12-18
---

A fixed-size block of [[virtual memory]], typically 4 kilobytes, that the operating system maps to physical memory.

## In plain terms

:::plain[In plain terms]
A page is a chunk of memory the operating system moves and maps as a unit. The 4 kilobyte page is the traditional size on x86. When a program uses an address, the hardware translates it into a real [[physical address]] by looking up which page it belongs to and where that page lives. The program sees one big flat space, but underneath its memory is a set of pages the kernel places, moves and protects one at a time.
:::

## The idea, more precisely

Memory is divided into fixed-size pages, and the mapping from a virtual page to a physical [[frame]] is held in a [[page table]]. Translation splits an address into a [[virtual page number]] and an [[offset]] within the page; the offset is unchanged by translation, which lets a page be moved without fixing up every address. Pages come in sizes: the classic 4 KB, plus [[huge page|huge pages]] of 2 MB and 1 GB that let one translation entry cover far more memory. The page is the unit of protection, of mapping, and of movement, and because translation happens on every access, the hardware caches recent translations in the [[tlb]].

## A concrete example

A process touches address `0x7f2a_1b3c_0040`. The hardware splits it into a virtual page number and a 12-bit offset, since 4 KB is 2 to the 12. The page number goes to the TLB; on a hit the physical frame is known and the offset is appended, in a few cycles. On a miss the hardware walks the page table, possibly several levels deep, costing a few extra memory accesses. If the page is not present, the [[page fault|fault]] traps to the kernel, which loads it from disk or allocates a zero page, a cost of microseconds to milliseconds.

## Where you meet it

You meet pages in the kernel tools you already use: `top` and `ps` report resident set size in kilobytes, `pmap` lists a process's mappings page by page, and `/proc/<pid>/smaps` shows how many pages are dirty or shared. A database keeps its buffer pool in fixed-size pages and flushes its log in page units. A web server serving files uses `mmap` to map the file into pages. Latency-sensitive software asks for huge pages with `madvise`, because per-page faults are too expensive on a hot path.

## What people get wrong

People treat a page as a thing in memory, but a virtual page is a name and a frame is the physical storage it maps to. Others assume the page size is fixed at 4 KB, when modern systems also offer 2 MB and 1 GB huge pages. And a page is not a [[cache line]]: the cache line is 64 bytes and belongs to the CPU, the page is kilobytes and belongs to the [[MMU]].

## The first principle

Pages exist because a program should not have to know where its memory physically sits, and the machine needs a coarse unit to manage a space far larger than its own memory. By mapping memory in fixed blocks, the operating system can relocate a program, protect one process from another, and move unused data to disk, all without the program noticing. The block size is the balance: small enough to waste little, large enough to keep the tables affordable.

## Related terms

- [[tlb]]
- [[virtual memory]]
- [[page fault]]
- [[frame]]

## Used in

- [Virtual memory](/foundations/virtual-memory)
- [The operating system](/systems/operating-system)
