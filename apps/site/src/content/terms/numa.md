---
tier: working
domain: concurrency
kind: concept
related: [first touch, numactl, local memory, remote memory]
last_reviewed: 2026-12-18
---

Non-uniform memory access: on a multi-socket machine, memory attached to one CPU is faster for that CPU than the other.

## In plain terms

:::plain[In plain terms]
On a big server with two or more processor sockets, each socket has memory attached directly to it. A core reads its own memory quickly, but reaching the other socket's memory must cross a link between the chips, which takes longer. [[NUMA]] names that uneven cost: the time to reach memory depends on where the data sits relative to the core reading it.
:::

## A concrete example

A two-socket server where [[local memory]] has about 80 nanoseconds of latency and [[remote memory]] about 130 nanoseconds, a gap of roughly 60 percent. A program that runs one thread per socket and keeps each thread's data on its own socket runs near the local number. A program where every thread touches one shared array on socket 0 makes the socket 1 threads pay the remote price on every access, and throughput can fall by a third or more.

## Where you meet it

You meet NUMA on any machine with more than one socket, and in the tools that manage it: [[numactl|numactl]] binds a process to a node, lstopo draws the machine topology, and Linux reports per-node counts under /sys/devices/system/node. Databases, the JVM and low-latency trading systems all expose settings for it, because ignoring it quietly costs time.

## Related terms

- [[first touch]]
- [[numactl]]
- [[local memory]]
- [[remote memory]]

## Used in

- [NUMA, memory pools, and allocation-free paths](/low-latency/numa-and-memory-pools)
