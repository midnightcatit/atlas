---
tier: deep
domain: hardware
kind: mechanism
related: [latch, register, clock, setup-time, hold-time]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

A one-bit memory that copies its input only at a clock edge and holds it the rest of the time.

## In plain terms

:::plain[In plain terms]
A [[flip-flop]] stores one bit and changes it at one exact moment: the clock edge. Just before the edge it looks at its input, and just after the edge its output shows that value and nothing moves it until the next edge. It is two [[latch|latches]] arranged so one is open while the other is shut, which turns a transparent door into a camera that takes one snapshot per tick.
:::

## The idea, more precisely

The common design is the master-slave flip-flop: two latches in series with opposite enables, so while the clock is low the first is open and the second shut, and while it is high the roles swap. The result is edge-triggered: the value on the data input at the instant of the edge is captured, and the output changes only after. This single point of capture is what makes a large design tractable, because every flip-flop on a shared [[clock]] updates together, so timing reduces to one bounded question between any two of them. Two numbers bound the capture: [[setup time]] before the edge and [[hold time]] after.

## A concrete example

A D flip-flop on a 7 nm process has a setup time near 20 ps and a hold time near 10 ps, so the data must be steady from 20 ps before the rising edge until 10 ps after it. On a 3 GHz clock one period is 333 ps, so a path from one flip-flop to the next must finish well inside that, after the clock-to-output delay, the logic and the wire. The flip-flop itself costs only tens of picoseconds; almost all the budget goes to the logic between two of them.

## Where you meet it

Every register in a CPU, every pipeline stage and every state bit in a [[finite state machine]] is a row of flip-flops. In an [[FPGA]] they are pre-built in the fabric: a Xilinx or Intel device has hundreds of thousands, each usable as a plain D flip-flop or as a small lookup table with storage. Writing `always_ff` in SystemVerilog or a rising-edge `process` in VHDL asks for one flip-flop per bit.

## What people get wrong

A flip-flop is not a latch, though the words are swapped constantly. A [[latch]] is transparent for half a cycle, so a change can ripple through several of them; a flip-flop samples at one edge and holds, which is why edge-triggered parts are the default. People also assume the flip-flop reads its input at the exact edge with no tolerance, when real parts need the data steady across a small window, and missing it produces [[metastability]].

## The first principle

A flip-flop exists to make state change at one agreed instant. Raw feedback memory works but cannot be paced, because a value can pass through several storage cells in one signal transit. Letting the value through for a moment and slamming the door at the edge, with every part slamming at the same edge, gives a clean rule: state before the edge, state after, nothing between. That rule is the foundation of all synchronous logic.

## Related terms

- [[latch]]
- [[register]]
- [[clock]]
- [[setup time]]
- [[hold time]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Bits and gates](/foundations/bits-and-gates)
