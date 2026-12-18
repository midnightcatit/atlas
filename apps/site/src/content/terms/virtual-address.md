---
tier: working
domain: operating systems
kind: concept
related: [virtual memory, physical address, mmu, page]
last_reviewed: 2026-12-18
---

The address a program uses. The [[MMU]] translates it to a [[physical address]] before memory is touched.

## In plain terms

:::plain[In plain terms]
A [[virtual address]] is the address a program works with. The program never touches physical memory directly; the memory management unit translates each virtual address into a physical one before the access happens. This indirection lets each process have its own private space, lets the operating system move data around, and lets a program use addresses larger than the physical memory present.
:::

## A concrete example

Two processes each use the virtual address 0x400000 for their own code, but the hardware maps them to different physical frames, so neither can see or corrupt the other. A program can allocate a 1 GB array even on a machine with 512 MB of RAM, because the virtual range points to physical memory only on demand. When a mapping is missing, the access triggers a [[page fault]] and the kernel supplies the frame.

## Where you meet it

You meet virtual addresses in the output of a debugger, in the memory ranges a process maps, and in the crash addresses a program prints. Interpreters, garbage collectors and sandboxes all rely on the virtual address space. A 64-bit machine gives each process a range so large that running out is rarely about addresses, only about physical memory.

## Related terms

- [[virtual memory]]
- [[physical address]]
- [[mmu]]
- [[page]]

## Used in

- [Virtual memory](/foundations/virtual-memory)
