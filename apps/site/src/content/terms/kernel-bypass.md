---
tier: working
domain: networking
kind: mechanism
related: [dpdk, af-xdp, rdma, user mode]
last_reviewed: 2026-12-18
---

Handling network or device I/O in user space instead of through the kernel, to cut the per-message overhead.

## In plain terms

:::plain[In plain terms]
[[Kernel bypass]] runs network and device I/O in the application instead of through the operating system, to cut the per-message overhead. A driver in the program talks straight to the network card, skipping the system calls, the copies, and the interrupts the kernel would do. The application takes on the work of managing the hardware, and in return each packet costs far less to handle.
:::

## A concrete example

A market data path might handle a packet in about 80 nanoseconds with a user-space driver, where the same packet through the kernel stack costs one to two microseconds, more than ten times as much. The cost is control: the application polls the card in a tight loop rather than waiting for an interrupt, and it owns the rings the card reads and writes. When the traffic comes in bursts, that polling means burning a core even when idle.

## Where you meet it

You meet kernel bypass in trading systems and other latency-critical paths, in frameworks like [[dpdk|DPDK]] and [[af-xdp|AF_XDP]], and in [[rdma|RDMA]], where one machine writes straight into another's memory. A smart network card can move some of the work off the processor entirely. The whole idea is to keep a packet from crossing the kernel boundary, which is why it lives in [[user mode]] and why it demands careful tuning to keep the interface up.

## Related terms

- [[dpdk]]
- [[af-xdp]]
- [[rdma]]
- [[user mode]]

## Used in

- [Quant: a tick, end to end](/journeys/quant)
- [19 The kernel network stack and kernel bypass](/systems/kernel-bypass)
- [26 The trading path](/low-latency/trading-path)
