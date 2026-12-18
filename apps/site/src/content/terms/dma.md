---
tier: working
domain: hardware
kind: mechanism
related: [bus, interrupt, kernel bypass, memory-mapped i/o]
last_reviewed: 2026-12-18
---

Direct memory access: a device moving data to or from memory without the CPU copying each byte.

## In plain terms

:::plain[In plain terms]
Direct memory access lets a device move data to or from memory on its own, without the processor fetching and storing every byte. The device is told where to read or write and how much, then it runs the transfer by itself. The processor is free to do other work meanwhile, and it is told when the move is finished, which is far more efficient than the CPU standing by and copying.
:::

## A concrete example

A disk controller reads a 1 megabyte block straight into the application's buffer, then raises an [[interrupt]] to say it is done. Without the direct path, the CPU would copy that same megabyte twice, once from the device and once into place, a million round trips of work it can now spend elsewhere. On a fast network at 100 gigabits per second the saving is not a nicety but the only way to keep up at all.

## Where you meet it

You meet a [[DMA]] engine in every device that moves bulk data: disk and network controllers, GPUs, and the accelerators behind a fast trading system. A network card fills receive buffers by DMA so the kernel can hand them straight to an application, which is how high-speed networking avoids a per-byte copy. It is the quiet machinery under a [[bus]] and the reason a device can keep working while the processor moves on to its next task.

## Related terms

- [[bus]]
- [[interrupt]]
- [[kernel bypass]]
- [[memory-mapped i/o]]

## Used in

- [14 Storage and I/O](/foundations/storage-and-io)
- [18 Networking](/systems/networking)
- [19 The kernel network stack and kernel bypass](/systems/kernel-bypass)
- [25 Hardware acceleration](/low-latency/hardware-acceleration)
- [Build an inference service](/build/inference-service)
