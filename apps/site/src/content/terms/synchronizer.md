---
tier: deep
domain: hardware
kind: mechanism
related: [metastability, flip-flop, clock, clock-domain]
references:
  - Clifford Cummings, "Clock Domain Crossing (CDC) Design and Verification Techniques Using SystemVerilog", SNUG 2008
  - Harris and Harris, Digital Design and Computer Architecture
last_reviewed: 2026-12-18
---

Two or more flip-flops in a row that give an outside signal time to settle before the rest of the circuit uses it.

## In plain terms

:::plain[In plain terms]
When a signal comes from a part of the chip running on a different clock, you cannot trust the value the first [[flip-flop]] catches, because it might land mid-change and wobble. So you put a second flip-flop behind the first and give the wobble a whole clock period to fall to a clean 0 or 1 before anything else reads it. That two-flop chain is a [[synchronizer]]: it does not stop the wobble, it waits it out.
:::

## The idea, more precisely

A basic two-flop synchronizer takes the asynchronous input into the first [[flip-flop]], whose output feeds a second flip-flop on the same destination [[clock]], and the rest of the design reads only that. If the first flop goes [[metastability|metastable]], the second gets a full period to see it resolve, and the chance it is still unsettled a period later is small enough that a third flop pushes the failure rate below the machine's life. The cost is latency: the signal is delayed by two destination clocks. Two rules keep it safe: the source must be a single bit, because synchronizing a multibit value bit by bit can catch a mix, and any logic using it must be registered.

## A concrete example

A 100 MHz control signal is received by a 200 MHz domain through a two-flop synchronizer. The input is delayed by two destination clocks of 5 ns each, so 10 ns of added latency. If the flop resolves well under 5 ns, as it almost always does, the handoff is clean, and a designer computes an MTBF for the chain, often thousands of years. If one stage is not enough, a third flop multiplies the MTBF by a large factor at the cost of one more 5 ns period. For wider data the pattern is a handshake or a small asynchronous [[FIFO]], not a bank of synchronizers.

## Where you meet it

Every chip that talks to the outside world has synchronizers at its edges: a button press arriving at a pin, a network receive line, a signal from a second chip on the board. A USB controller synchronizes the link clock into the core; an Ethernet MAC synchronizes the recovered wire clock into the system clock. You meet the tooling too: CDC lint tools from Synopsys and Cadence flag every signal that crosses a [[clock domain]] without one, because a missed synchronizer is a bug that appears only in the field.

## What people get wrong

A synchronizer is not a fix for a bad clocking plan, and it cannot move wide data safely. People synchronize an 8-bit counter bit by bit and then read a value that was never true, because the bits crossed at slightly different times; the safe rule for data is a handshake or an asynchronous FIFO. Others think one flip-flop is enough, which leaves the metastable value free to fan out and be read differently downstream.

## The first principle

A synchronizer exists because two systems with no shared time base cannot be made to agree on when a bit is valid. The alternative, a full asynchronous handshake with request and acknowledge signals, is correct but costs more wires, power and design effort. The synchronizer is the cheap bet: accept that the first sample may be unreliable, and spend a clock or two letting it settle, so a probabilistic guarantee replaces a hard one and turns an unavoidable uncertainty into a failure rate low enough to ignore.

## Related terms

- [[metastability]]
- [[flip-flop]]
- [[clock]]
- [[clock domain]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Bits and gates](/foundations/bits-and-gates)
