---
tier: deep
domain: hardware
kind: metric
related: [critical-path, slack, setup-time, clock]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
last_reviewed: 2026-12-18
---

How long a gate takes to change its output after its input changes.

## In plain terms

:::plain[In plain terms]
A logic gate is not instant. When its input flips, the output follows after a small delay, because the transistors have to charge or discharge the capacitance on the wire. That delay is the [[propagation delay]], usually tens of picoseconds. It is the fundamental unit of time in digital logic: sum it along the gates a signal passes through and you get how long the whole path takes, which is what the [[clock]] period must cover.
:::

## The idea, more precisely

Every gate drives a load, the input capacitance of whatever it feeds plus the wire, and charging that load through the transistors takes time, so the delay grows with the load. Two numbers describe a gate: the delay when the output rises and when it falls. Fanning one gate out to many inputs makes it slower, and a longer wire adds its own delay. A path's delay is the sum along it, so depth, the number of gates in series, sets latency. A faster process shrinks the per-gate delay, which is why a smaller node delivers a faster clock for the same logic.

## A concrete example

A two-input NAND in a 5 nm process has a propagation delay of about 5 to 10 ps driving a small load. A 64-bit ripple-carry adder is about 64 full adders deep, and each full adder is a few gate delays, so the carry chain alone is a few hundred picoseconds. On a 3 GHz clock the period is 333 ps, so a 64-bit ripple adder cannot fit in one cycle and has to be pipelined or replaced with a [[carry lookahead]] design whose depth is logarithmic. The fastest adders trade area for fewer levels, because delay, not gate count, is the budget.

## Where you meet it

Propagation delay is the number behind every timing report from a synthesis or place-and-route tool, and it shows up as the rise and fall delays printed for each cell and net. It is why a datasheet quotes a maximum gate delay over temperature and voltage, and why a chip that passes at room temperature can fail in a hot rack. In memory, the access time of an SRAM is its propagation delay through the sense amplifiers.

## What people get wrong

People conflate propagation delay with [[latency]]; they differ. Propagation delay is the delay of one gate or one path; latency is the delay of a whole operation, many paths; the clock period is the budget the longest path must fit inside. Others assume delay is fixed, when it varies with load and across process, voltage and temperature corners. And a shorter path is not always faster: adding gates can shorten the critical path by removing a long series chain.

## The first principle

Propagation delay exists because changing a voltage takes energy and time. A gate cannot move its output instantly, because the output is a capacitance that has to be filled or drained through a finite resistance. This is not a shortcoming to be designed away; it is a consequence of the physics of charge. Every speed number in a computer is ultimately a count of these small delays, so computation has a floor set by how fast a signal can be pushed through a wire and a switch.

## Related terms

- [[critical path]]
- [[slack]]
- [[setup time]]
- [[clock]]

## Used in

- [Bits and gates](/foundations/bits-and-gates)
- [Arithmetic circuits](/foundations/arithmetic-circuits)
- [Sequential logic](/foundations/sequential-logic)
