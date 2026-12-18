---
tier: deep
domain: hardware
kind: metric
related: [critical-path, setup-time, hold-time, clock]
references:
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
  - Harris and Harris, Digital Design and Computer Architecture
last_reviewed: 2026-12-18
---

The spare room in a clock period after the slowest path has finished. Negative slack means the clock is too fast.

## In plain terms

:::plain[In plain terms]
Slack is how much time you have left over. Take the clock period, subtract everything a signal has to do between two flip-flops, and what remains is slack. If there is time to spare, the slack is positive and the design is fine. If the path takes longer than the period, the slack is negative: the data arrives too late, and the chip will not work at that speed. Timing closure is the business of hunting negative slack and removing it.
:::

## The idea, more precisely

For each path between a launch [[flip-flop]] and a capture flip-flop, the data has a required arrival time and an actual arrival time, and slack is required minus actual. For a setup check the required time is the next edge minus [[setup time]], so positive slack means the data arrives early enough. For a hold check the rule is inverted. A design has two slack numbers per path, one for setup at the slow corner and one for hold at the fast corner, and a chip is good only when every path has non-negative slack in both. The worst slack in the whole design, reported as WNS, sets the maximum clock frequency.

## A concrete example

Suppose a path through a multiplier has a launch delay of 40 ps, logic delay of 260 ps, and wire delay of 20 ps, so the data arrives 320 ps after the edge. On a 3 GHz clock the period is 333 ps and the capture flop needs setup of 20 ps, so the required arrival is 313 ps. Actual minus needed gives slack of 313 - 320 = -7 ps, a small violation. The designer has a few moves: shorten the logic by 7 ps or more, split it with a [[pipeline]] stage so each half has a full period, or slow the clock to about 2.9 GHz.

## Where you meet it

Slack is the language of timing reports from Synopsys PrimeTime, Cadence Tempus and the place-and-route tools, and every chip project lives or dies on its worst negative slack. When an overclocker pushes a CPU past its rated speed, they are trading away slack until the chip fails, and the failure is a setup path with negative slack. In an [[FPGA]] flow the timing report is the first thing you read after synthesis, and a design that misses timing runs at a lower clock or not at all.

## What people get wrong

Negative slack does not mean the chip is broken, just that it is broken at that frequency, and a slower clock often fixes a setup violation. A negative hold slack is different: it does not improve with a slower clock, because hold is a race on the same edge, so it has to be fixed in the logic. People also treat slack as a single number, when every path has its own.

## The first principle

Slack exists because the clock period is a hard wall and the logic between two flip-flops is a fixed cost. The clock cannot wait for the slowest path any more than a metronome waits for a slow note, so every path has to finish inside the beat or the design fails. Slack is the margin that tells you how close to the wall you are, and timing closure is the craft of moving work off the wall: less logic per cycle, more cycles, or a slower beat.

## Related terms

- [[critical path]]
- [[setup time]]
- [[hold time]]
- [[clock]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Microarchitecture](/foundations/microarchitecture)
- [Bits and gates](/foundations/bits-and-gates)
