---
tier: deep
domain: operating systems
kind: mechanism
related: [kernel, user-mode, kernel-mode, context-switch]
references:
  - Tanenbaum and Bos, Modern Operating Systems
  - Linux man pages, syscalls(2)
last_reviewed: 2026-12-18
---

A request from a program to the operating system kernel, such as reading a file or sending a packet.

## In plain terms

:::plain[In plain terms]
A normal program runs with no power to touch the disk, the network, or another program's memory. When it needs one of those things, it asks the kernel, the trusted core of the operating system, to do it. A system call is how it asks: the program puts a number for the operation and its arguments in registers, then runs a special instruction that hands control to the kernel. The kernel does the work and returns a result.
:::

## The idea, more precisely

The system call is the boundary between [[user mode]] and [[kernel mode]]. Because user code cannot execute privileged instructions or reach kernel memory, every operation that touches shared or protected resources goes through this door. The mechanics are fixed: the program loads a system call number and the arguments into set registers, runs an instruction such as `syscall` on x86-64 or `svc` on ARM, and the CPU switches privilege level and jumps to a kernel entry point. The kernel validates the arguments, does the work, and returns. The cost is the crossing: saving and restoring registers, changing privilege, and the loss of speculation across the boundary.

## A concrete example

Reading one byte from a file is `read(fd, buf, 1)`, a single system call. On a modern machine the crossing alone costs roughly 100 to 300 ns before any I/O happens, and the actual disk read, if the page is not cached, adds milliseconds. Send a million one-byte messages with one `send` call each and the crossings alone cost 100 to 300 ms; batch them into `sendmmsg` calls of a thousand messages and the same million bytes go out in far less time, because the per-crossing cost is amortized. That gap is the reason for `io_uring` and [[kernel bypass]].

## Where you meet it

You meet system calls in `strace`, which prints every call a program makes, and in a profiler's flame graph, where a wide band under `read`, `send` or `epoll_wait` is time spent in the kernel. High-performance software counts them: a latency system keeps the number per message low, which is why it uses `epoll` to wait on many sockets at once and `io_uring` to submit batches. In a container the same call crosses extra layers, so each one costs more.

## What people get wrong

A system call is not a function call. A normal function call costs a few nanoseconds and stays in user mode; a system call changes privilege and costs hundreds. And not every operation needs one: some are served in user space through the [[vdso]], so `clock_gettime` is often far cheaper than a real system call. Mixing up a library call such as `printf` with the underlying `write` is common.

## The first principle

A system call exists because a program cannot be trusted with the machine. If any program could execute privileged instructions, reach any memory and program any device, one bug could corrupt everything else, and there would be no isolation at all. So the kernel keeps the dangerous operations to itself and exposes them through a narrow, checked door. Safety comes from a boundary you must ask to cross, and the price of that safety is the per-crossing overhead.

## Related terms

- [[kernel]]
- [[user mode]]
- [[kernel mode]]
- [[context switch]]

## Used in

- [The operating system](/systems/operating-system)
- [The kernel network stack and kernel bypass](/systems/kernel-bypass)
- [Systems programming](/systems/systems-programming)
