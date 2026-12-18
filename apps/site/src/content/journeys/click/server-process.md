---
title: The process behind the socket
last_reviewed: 2026-12-18
references:
  - Michael Kerrisk, The Linux Programming Interface
  - Andrew Tanenbaum, Modern Operating Systems
  - Silberschatz, Galvin and Gagne, Operating System Concepts
---

The server is not the machine. It is a process on the machine, waiting on a socket, and the kernel decides when that process runs. The click's request becomes work for that process only after the kernel has matched the connection and woken the right thread.

:::plain[In plain terms]
A socket is the kernel's handle for the connection, and the server's `accept` returns a new socket for this one client. The server then calls `read`, the kernel copies the request into the process, and the handler runs. Between the packet and the handler sit a system call and a scheduler decision.
:::

## A process that waits

A server process starts, creates a socket, binds it to an address and port, and calls `accept`. The process is then asleep, waiting for a connection. When the client's handshake completes, the kernel makes the connection ready and wakes the process. `accept` returns a new socket for that client, and the process can read the request.

That wait is the whole shape of a server. It is not a loop that checks the network; it is a process the kernel parks until there is work. Module 15 covers the process state and the scheduler that chooses what runs next.

## The system call

The request is in kernel memory, in the socket's receive buffer. The process cannot read kernel memory directly, so it calls `read` or `recv`, and the kernel copies the bytes into the process's buffer. That copy is the crossing from kernel to user, and it costs more than the arithmetic the handler will do with the bytes.

A server that reads one message per call pays a crossing per message. A server that reads a batch pays one crossing for many. That is the same trade module 15 makes with every system call, and it is why the shape of the read matters as much as the speed of the handler.

## The scheduler decides when

Even with the request ready, the process may not run immediately. The kernel's scheduler chooses among ready threads, and the process may have been preempted by something with a higher priority or a fairer share. On a general-purpose machine the time slice is measured in milliseconds, and the click's work is measured in microseconds, so one preemption can dominate the wait.

A latency-critical service pins its threads and keeps the scheduler out of the way. A normal web service accepts the preemption and makes the work short enough that it rarely matters. Both are choices about the same mechanism.

## What the click is here

The click is now a request in a process's buffer, with a file descriptor, a thread, and a stack. It has left the network and entered the program. The next station is the service layer, where the process checks who is asking and applies the rule that decides whether the buy is allowed.
