---
tier: working
domain: operating systems
kind: mechanism
related: [preemption, context switch, round-robin, thread]
last_reviewed: 2026-12-18
---

The part of the kernel that decides which thread runs next, and for how long.

## In plain terms

:::plain[In plain terms]
The scheduler is the part of the operating system that chooses which thread or process runs on the CPU at any moment. There are always more runnable threads than cores, so the scheduler decides who goes next and how long they keep the CPU before being switched out. Its choices set how responsive the machine feels and how fairly time is shared.
:::

## A concrete example

A four-core laptop with 200 runnable threads has about 50 waiting per core. On a desktop the scheduler gives each a time slice of a few milliseconds and picks the next by priority and fairness, so no thread starves. On a server, a thread that blocks on I/O is taken off the CPU and a waiting one runs at once, keeping the core busy. The switch itself is a [[context switch]], a few microseconds.

## Where you meet it

You meet the scheduler in every operating system: Linux's CFS and its newer EEVDF, the Windows priority-based scheduler, and macOS. You tune it with nice, taskset and chrt, and you watch it in top, ps and /proc. Real-time kernels use a different scheduler built for deadlines.

## Related terms

- [[preemption]]
- [[context switch]]
- [[round-robin]]
- [[thread]]

## Used in

- [The operating system](/systems/operating-system)
