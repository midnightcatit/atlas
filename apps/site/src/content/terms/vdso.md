---
tier: working
domain: operating systems
kind: mechanism
related: [syscall, kernel mode, user mode, monotonic clock]
last_reviewed: 2026-12-18
---

A small page the kernel maps into every process so some system calls, such as reading the clock, are served without a trap.

## In plain terms

:::plain[In plain terms]
A system call normally means a trap into the kernel, which is far slower than an ordinary function call. Some calls, though, only read data the kernel has already put where a program can see it, such as the current time. The [[vdso|vDSO]] is a small piece of kernel code mapped into every process, so calls like reading the clock run as a normal function call with no trap at all.
:::

## A concrete example

A program calling clock_gettime a million times a second would spend most of its time entering and leaving the kernel if each call were a trap, at roughly 100 to 1,000 cycles each. With the vDSO the call reads the current time from a shared page in tens of cycles, so gettimeofday and clock_gettime become cheap enough to call in a tight loop. The kernel updates the shared page from the timer.

## Where you meet it

You meet the vDSO on Linux, where it backs clock_gettime, gettimeofday and getcpu, and you can see it as a mapped region named linux-vdso.so.1 in a process's memory maps. Its cost shows up in latency work, where reading the clock in a hot loop must not trap. macOS and Windows have their own ways to make clock reads cheap.

## Related terms

- [[syscall]]
- [[kernel mode]]
- [[user mode]]
- [[monotonic clock]]

## Used in

- [The operating system](/systems/operating-system)
- [Measuring time](/low-latency/measuring-time)
