---
tier: deep
domain: hardware
kind: mechanism
related: [latch, flip-flop, register, setup-time, hold-time, slack]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

A signal that ticks at a fixed rate and tells the circuit when to change state.

## In plain terms

:::plain[In plain terms]
The clock is the heartbeat of a digital circuit, a square wave swinging between 0 and 1 at a steady rate. Nothing decides when to act on its own; values change only at the instant the clock crosses a threshold, called an edge. Between edges the circuit settles and the next values are prepared. One shared clock keeps millions of small parts moving together instead of drifting apart.
:::

## The idea, more precisely

A clock has a period and a frequency, reciprocals of each other. A 3 GHz part has a period near 333 picoseconds. Two edges matter, rising and falling, and most designs use one, so every [[flip-flop]] on the net samples its input at the same instant. The period is a budget: between two edges a signal must travel from one storage element, through the logic between, to the next with time to spare. The longest such path, the [[critical path]], decides how short the period can be, so the clock rate follows from the slowest logic rather than a dial you can turn freely.

## A concrete example

A 3 GHz CPU has a period of about 333 ps. Suppose the longest gate chain between two [[register|registers]] takes 280 ps to settle, leaving 53 ps of margin, the [[slack]]. Each flip-flop also needs [[setup time]] and [[hold time]] satisfied, windows of a few tens of picoseconds around the edge. If a path grew past 333 ps the design would fail at that frequency and the tool would report negative slack. To reach 4 GHz the period drops to 250 ps, so that path must shrink by 30 ps, usually by adding a [[pipeline]] stage or splitting the logic.

## Where you meet it

Every processor is named by its clock: a 3.5 GHz Ryzen, a 3.2 GHz Apple M-series core, a 2.4 GHz Xeon. The rate is in the spec sheet, but not the whole story, since a core can finish more than one instruction per tick ([[ipc]]). The clock is everywhere else too: DDR5 memory has its own, [[PCIe]] has a reference, and an Ethernet [[PHY]] recovers one from the wire. When two such domains exchange data, a [[synchronizer]] bridges them.

## What people get wrong

The clock is not what makes a machine fast. A higher frequency helps only if work per tick holds, and a deeply pipelined chip can run hot yet finish fewer instructions per second than a slower one. The clock also does not reach every part at once, so skew eats into the margin. Nor is it the only way to sequence logic: asynchronous designs exist, they are just harder to verify.

## The first principle

The clock exists to make timing tractable. Without a shared tick, every part would negotiate when to act, and delays would have to be reasoned about as continuous time, hard to bound and harder to verify. One periodic edge reduces that to a single question: is the data ready before the edge and still valid after it? Answer it for the worst path and the design is correct by construction.

## Related terms

- [[latch]]
- [[flip-flop]]
- [[register]]
- [[setup time]]
- [[hold time]]
- [[slack]]

## Used in

- [Bits and gates](/foundations/bits-and-gates)
- [Sequential logic](/foundations/sequential-logic)
- [Microarchitecture](/foundations/microarchitecture)
