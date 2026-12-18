---
tier: deep
domain: hardware
kind: metric
related: [setup-time, flip-flop, clock, propagation-delay]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

How long after the clock edge the input must stay steady so the [[flip-flop]] does not read the next value early.

## In plain terms

:::plain[In plain terms]
[[Hold time]] is the mirror image of [[setup time]]. Just after the clock edge, the flip-flop still needs its input to stay put for a short moment. If the value changes too soon, the flop can grab the new value when it was meant to keep the old one, as if it took the picture a fraction after the shutter. Hold time is that short stretch after the edge during which the input must not move.
:::

## The idea, more precisely

Setup and [[setup time]] bracket the edge: setup is before, hold is after. Inside the flip-flop the sampling node needs a moment to finish latching once the edge has fired, so a change at the input too soon after the edge can leak through and corrupt the captured bit. The hold check compares two paths: the shortest delay from a launch flop to a capture flop must still be longer than the capture flop's hold time. Because it uses the fastest path, a hold violation is a race, and the classic cause is a path so short the new data arrives before the capture flop has finished with the old one.

## A concrete example

Take a 7 nm flip-flop with a 20 ps setup time and a 10 ps hold time. Suppose two flops sit 15 ps of wire apart. The launch flop changes its output 5 ps after the edge, and that value reaches the capture flop at 5 + 15 = 20 ps, but the capture flop needs its input steady until 10 ps after the edge, so it passes. Now imagine a near-zero path where the data arrives at 8 ps. That is inside the 10 ps hold window, a hold violation, and it does not care how slow the clock runs: both flops fire on the same edge.

## Where you meet it

Hold time matters most when a path has almost no logic, common in a shift register or a scan chain. It is why place-and-route tools insert delay cells on short paths during timing closure, and why hold is checked at the fast process corner while setup is checked at the slow one. At a chip boundary, a device that releases its output too early relative to the receiver's clock can hold-violate it, which is why source-synchronous interfaces send a strobe alongside the data.

## What people get wrong

The most common error is thinking a hold violation can be fixed by slowing the clock. It cannot. Setup and hold scale in opposite directions: slowing the clock helps setup and does nothing for hold, because hold is a race between two flops on the same edge and the period never enters the check. People also assume hold is always easier than setup, when in practice a hold fix has to add real delay to a real net.

## The first principle

Hold time exists because a flip-flop, once it has decided, must not be contradicted. The edge tells it to capture, but the capture is not instant, and the input is the only thing that can disturb it. By requiring the input to hold still for a moment after the edge, the flop is insulated from its own input while it finishes. A storage element needs a quiet window on both sides of the instant it acts, and hold time is the half a slow clock cannot widen.

## Related terms

- [[setup time]]
- [[flip-flop]]
- [[clock]]
- [[propagation delay]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Bits and gates](/foundations/bits-and-gates)
