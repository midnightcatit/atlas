---
tier: working
domain: hardware
kind: mechanism
related: [in-order, reorder buffer, register renaming, superscalar]
last_reviewed: 2026-12-18
---

A processor that runs instructions as their inputs become ready, not strictly in program order.

## In plain terms

:::plain[In plain terms]
An out-of-order processor does not wait for each instruction to finish before starting the next. It looks ahead, finds instructions whose inputs are already ready, and runs those first, filling in the waiting ones when their data arrives. From outside, the program still behaves as if it ran in order, because results are committed in the original order even when the work happened out of order.
:::

## A concrete example

A program computes a = load x, then b = a + 1, then c = load y, then d = c + 1. The load of y does not need a, so an out-of-order core issues it while it is still waiting for the load of x to return from memory, which can take hundreds of cycles. Work that would otherwise sit idle gets done. If both loads miss cache at 200 cycles each, overlapping them saves close to half the stall time.

## Where you meet it

You meet out-of-order execution in almost every modern CPU: Intel and AMD x86 chips, and Apple and Arm designs. The [[reorder buffer|reorder buffer]] and [[register renaming|register renaming]] are the parts that make it safe, and performance tools such as [[perf|perf]] show the stalls it hides. In-order cores still exist where power matters more, such as small embedded chips.

## Related terms

- [[in-order]]
- [[reorder buffer]]
- [[register renaming]]
- [[superscalar]]

## Used in

- [Microarchitecture](/foundations/microarchitecture)
