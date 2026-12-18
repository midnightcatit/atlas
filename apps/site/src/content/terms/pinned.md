---
tier: working
domain: operating systems
kind: concept
related: [huge page, page fault, demand paging, virtual memory]
last_reviewed: 2026-12-18
---

A page locked in physical memory so it is never paged out, needed for [[DMA]] and latency work.

## In plain terms

:::plain[In plain terms]
Normally the operating system is free to move a program's pages around and even push them out to disk when memory is tight. A pinned page is one the kernel has promised to keep in physical memory at a fixed place and never swap out. Pinning is needed when something other than the CPU, such as a network card doing direct memory access, must read that memory at a known address.
:::

## A concrete example

A network driver gives the card a buffer for incoming packets. If the kernel paged that buffer out mid-transfer, the card would write to whatever now sits there. So the driver pins the buffer for the life of the transfer. In a latency-sensitive server the whole working set may be pinned, and mlock and mlockall on Linux, or VirtualLock on Windows, are how a program asks for it.

## Where you meet it

You meet pinning in device drivers, in [[rdma|RDMA]] and DMA code, and in low-latency trading where an engineer locks memory so a [[page fault]] cannot stall a hot path. C exposes mlock, Linux has a page hint, and databases pin their shared buffers so the buffer pool is never swapped.

## Related terms

- [[huge page]]
- [[page fault]]
- [[demand paging]]
- [[virtual memory]]

## Used in

No module or design uses this term yet.
