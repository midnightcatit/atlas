---
tier: deep
domain: hardware
kind: metric
related: [hold-time, flip-flop, slack, clock, propagation-delay]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

How long before the clock edge the input must be steady for a [[flip-flop]] to read it correctly.

## In plain terms

:::plain[In plain terms]
A flip-flop does not read its input in zero time. It needs the value sitting there, unchanged, for a small stretch just before the clock edge arrives. [[Setup time]] is that stretch. If the signal is still moving when the edge comes, the flop may catch a value that is neither the old one nor the new one, and the circuit gets garbage. It is the moment a camera needs the scene to hold still before the shutter clicks.
:::

## The idea, more precisely

Setup time is a parameter of a specific flip-flop on a specific process, in picoseconds, and it is asymmetric with [[hold time]], which governs the window after the edge. Together they define a forbidden zone around the edge during which the input must not change. Setup exists because the flop's internal transistors need time to charge the sampling node before the edge commits the value. On a timing path the check is: the data launched from the previous flop, plus its clock-to-output delay, plus the logic and wire delay, must arrive at the destination at least one setup time before the next edge. A path that fails is a setup violation.

## A concrete example

On a 7 nm process a flip-flop might have a setup time near 20 ps and a hold time near 10 ps. Picture a launch flop with 50 ps of clock-to-output, 200 ps of logic and 30 ps of wire, feeding a capture flop on a 3 GHz clock with a 333 ps period. The data arrives at 280 ps, and the capture flop needs it 20 ps before the next edge, so the deadline is 313 ps. There is 33 ps of [[slack]]. Grow the logic to 240 ps and the data arrives at 320 ps, past the deadline: a setup violation with negative slack.

## Where you meet it

Setup time decides whether a chip works at a given clock speed, so it drives every timing-closure effort. When a design fails timing the fix is almost always a setup fix: shorten the longest path, add a [[pipeline]] stage, or lower the clock. You also meet it at every chip boundary, where an input pin has a published setup time a board designer must respect, and at a memory's input, where the setup time of the address lines sets how early the address must appear.

## What people get wrong

Setup time is not symmetric with hold time, and they fail oppositely. A setup violation can often be fixed by slowing the clock, because the data gets more time. A [[hold time]] violation cannot, because it is a race against the same edge. People also assume setup time is a property of the clock net, but it belongs to the flip-flop. And a setup check is the worst case over process, voltage and temperature, not the average.

## The first principle

Setup time exists because deciding a bit takes physical time. A flip-flop is a small amplifier that has to resolve a voltage into a clean logic level, and resolving takes longer the closer the input is to the midpoint. By requiring the input to be settled a little before the edge, the flop gets a head start, so the decision happens quickly and reliably. The principle is that reliable sampling needs a stable input, and the setup window is the price of that stability.

## Related terms

- [[hold time]]
- [[flip-flop]]
- [[slack]]
- [[clock]]
- [[propagation delay]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Bits and gates](/foundations/bits-and-gates)
