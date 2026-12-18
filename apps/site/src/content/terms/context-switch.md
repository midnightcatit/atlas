---
tier: deep
domain: operating systems
kind: mechanism
related: [scheduler, thread, process, tlb]
references:
  - Tanenbaum and Bos, Modern Operating Systems
  - Linux man pages, sched(7)
last_reviewed: 2026-12-18
---

When the operating system stops one thread and starts another, saving and restoring its state.

## In plain terms

:::plain[In plain terms]
One CPU core runs one thread at a time, but it has to share itself among many. A [[context switch]] is the moment the kernel stops the running thread, saves everything about it, registers, stack pointer and program counter, and loads another thread's saved state so it can run. When the first thread is resumed later, it picks up exactly where it left off. The switch is fast but not free, and it is invisible to the program that got swapped out.
:::

## The idea, more precisely

A thread's context is its register set, its program counter, its stack pointer, and whatever else the hardware keeps per-thread. To switch, the kernel saves the current thread's registers into its control block, picks the next thread with the [[scheduler]], and restores that thread's registers, so the CPU resumes the new thread mid-instruction if needed. Part of the cost is this save and restore, a few hundred nanoseconds. The bigger cost depends on what is switched: a thread-to-thread switch within one process keeps the same [[page table]], so the [[tlb]] stays valid; a process-to-process switch changes the address space, so the TLB is flushed, and the first accesses after the switch miss.

## A concrete example

On Linux, `perf stat -e context-switches` counts them, and a microbenchmark of two threads ping-ponging on a pipe measures about 1 to 3 microseconds per switch on a typical x86 server. A process switch costs more: with a cold TLB and a cold cache, the true cost is several microseconds of degraded work after the switch. A busy server doing 100,000 switches a second spends a measurable slice of a core just switching. This is why a latency-sensitive thread is pinned to its own core, so it never gets switched out.

## Where you meet it

You meet context switches in `vmstat` and `pidstat`, which report a switch rate, and in the kernel's `sched_switch` tracepoint, which shows every switch with the reason. A web server under load switches thousands of times a second between connections, one reason event-driven servers that handle many connections on one thread avoid the cost. In a [[virtual machine]] the guest and host layers both switch. Real-time and trading systems use `SCHED_FIFO`, CPU isolation and busy-wait loops to keep the scheduler off the core.

## What people get wrong

People say a context switch costs a few microseconds, but the visible cost is small and the hidden cost, cold caches and a cold TLB, is what hurts a hot loop. Others use context switch and mode switch as if they were the same: a [[syscall]] changes from user to [[kernel mode]] and back within one thread, while a context switch changes which thread runs. A switch is not always bad: with more threads than cores, switching lets everyone progress.

## The first principle

A context switch exists because a machine has few cores and many things to do, and the operating system has to share the cores fairly and responsively. To pause a thread and resume it later, the kernel must capture and restore everything that defines where it was. Time-sharing requires saving state, and the cost of that save and restore is the price of running many threads on a few cores. It is invisible to the program, which is the point.

## Related terms

- [[scheduler]]
- [[thread]]
- [[process]]
- [[tlb]]

## Used in

- [The operating system](/systems/operating-system)
- [Measuring time](/low-latency/measuring-time)
- [Performance engineering](/systems/performance-engineering)
