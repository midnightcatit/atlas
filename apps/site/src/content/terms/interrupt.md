---
tier: working
domain: hardware
kind: mechanism
related: [dma, polling, kernel bypass, memory-mapped i/o]
last_reviewed: 2026-12-18
---

A signal from a device to the CPU that says an event happened, so the CPU pauses what it is doing and runs a handler.

## In plain terms

:::plain[In plain terms]
An interrupt is a signal from a device telling the processor that something happened. The processor pauses what it was doing, saves its place, runs a short handler for that event, and then resumes. It frees the processor from checking devices again and again: instead of asking whether a disk is done, it waits to be told, and spends its time on other work in between.
:::

## A concrete example

When a network card receives a packet it raises an interrupt, and the processor runs the handler that takes the packet off the card. Each interrupt costs about a microsecond of overhead, so at a hundred thousand packets a second the processor would spend all its time just entering and leaving handlers. To avoid that, the kernel switches to polling under load, checking the card in a loop instead, which trades a little latency for far less overhead.

## Where you meet it

You meet interrupts in every device driver and in the tuning of any high-throughput system: the value in `/proc/interrupts`, the choice of interrupt versus polling, the move to batch many events into one. They are what a keyboard uses to reach the processor and what a disk controller uses to signal a finished read, often after a [[dma]] transfer. On the fastest paths, avoiding interrupts entirely is the point of [[kernel bypass]].

## Related terms

- [[dma]]
- [[polling]]
- [[kernel bypass]]
- [[memory-mapped i/o]]

## Used in

- [14 Storage and I/O](/foundations/storage-and-io)
- [18 Networking](/systems/networking)
- [19 The kernel network stack and kernel bypass](/systems/kernel-bypass)
