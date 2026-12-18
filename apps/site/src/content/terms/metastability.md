---
tier: deep
domain: hardware
kind: concept
related: [synchronizer, flip-flop, setup-time, hold-time, clock-domain]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Clifford Cummings, "Clock Domain Crossing (CDC) Design and Verification Techniques Using SystemVerilog", SNUG 2008
last_reviewed: 2026-12-18
---

When a [[flip-flop]] samples an input right at its edge, its output can hang between 0 and 1 for a moment before settling.

## In plain terms

:::plain[In plain terms]
A flip-flop is meant to decide: is this bit a 0 or a 1? But if the input changes at the very instant of the clock edge, the flop can be caught mid-decision. Its output then balances for a short, unpredictable time between a clean 0 and a clean 1, like a coin landing on its edge, before it falls to one side. That wobble is [[metastability]], and if the circuit reads the output before it settles, it can read nonsense.
:::

## The idea, more precisely

Metastability is a physical property of any bistable element, not a defect. The storage loop has two stable states and one unstable point exactly between them. If the input transition and the clock edge arrive close enough, the loop is driven to that unstable point and has to fall off it, and the fall takes longer the closer it landed, which can in principle be very long. The window is the region around the edge bounded by [[setup time]] and [[hold time]]. It cannot be removed, only made rare, because the further past the window the input settles, the faster the loop resolves. That is why crossing between unrelated [[clock|clocks]] uses a [[synchronizer]].

## A concrete example

A flip-flop with a 20 ps setup window is fed a signal from another [[clock domain]] that toggles freely. The chance a given edge lands inside that 20 ps window is roughly 20 ps divided by the source period; at 100 MHz that is about 0.2 percent per edge. If the flop is given a full destination period to resolve before the next stage samples it, the chance it is still unsettled a nanosecond later is tiny, and a two-flop synchronizer often reaches an MTBF of thousands of years. That MTBF is the number a designer tracks, and it grows exponentially with the settle time granted.

## Where you meet it

Metastability is a fact of life at every boundary between unrelated clocks: a network card receiving frames on the wire clock into a CPU on its own clock, a sensor on a slow clock read by a fast bus, two chips talking over a link with no shared reference. Designers run static timing analysis that checks [[clock domain]] crossings, and a missed synchronizer shows up as a rare, temperature-dependent crash. It is why a design keeps to one clock wherever it can.

## What people get wrong

People think a synchronizer removes metastability, but it only gives the wobble time to settle, making a long-resolution failure vanishingly unlikely, never impossible. Others think the danger is reading the wrong value, when the real danger is reading an undefined value that then differs between two downstream copies, so different parts of the circuit disagree. And it is not only data: a control signal crossing domains is just as dangerous.

## The first principle

Metastability exists because digital values are an abstraction over continuous voltages. The abstraction assumes a signal is high or low, but a real signal takes time to cross, and a sampler that looks at the wrong instant sees the transition, not a level. Any two independently timed systems will occasionally coincide, so a correct design cannot assume they will not. Instead it bounds the chance that a coincidence lasts long enough to matter, pushing the residual risk below the machine's lifetime.

## Related terms

- [[synchronizer]]
- [[flip-flop]]
- [[setup time]]
- [[hold time]]
- [[clock domain]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Bits and gates](/foundations/bits-and-gates)
