---
tier: working
domain: hardware
kind: concept
related: [out of order, pipeline, hardware pipeline, superscalar]
last_reviewed: 2026-12-18
---

Running instructions strictly in program order, one after another.

## In plain terms

:::plain[In plain terms]
In-order execution runs instructions strictly one after another, in the order the program lists them. It is simple to reason about, because at any instant the machine is working on one instruction and everything before it is already done. The cost is idle time: when an instruction has to wait, for a slow memory read or a busy unit, the whole pipeline behind it waits too.
:::

## A concrete example

An in-order core fetches, decodes, and runs one instruction at a time, and if a load misses the cache and takes two hundred cycles, the next instruction cannot start until it returns. A modern out-of-order core looks ahead in the instruction stream, finds independent work, and runs that while the load is outstanding, so the stall is filled. Early ARM cores were in-order; today's x86 and Apple cores reorder instructions to keep their many units busy.

## Where you meet it

You meet in-order execution in the design of simpler processors and in the reason a modern one is more complex. Staying in program order keeps a core small and its timing predictable, which suits embedded chips and real-time work. Giving it up lets a design with several execution units stay fed, at the cost of bookkeeping to respect data dependences, and it is one of the biggest differences between a small core and a fast one.

## Related terms

- [[out of order]]
- [[pipeline]]
- [[hardware pipeline]]
- [[superscalar]]

## Used in

- [11 Microarchitecture](/foundations/microarchitecture)
