---
tier: deep
domain: hardware
kind: mechanism
related: [flip-flop, register, clock, metastability]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

A one-bit memory that lets its input through while an enable is high, and holds it otherwise.

## In plain terms

:::plain[In plain terms]
A latch is the simplest way to remember one bit. While its enable is high it is transparent: whatever you put in comes straight out, like an open door. The moment the enable drops, the door closes and the latch holds the last value, no matter what the input does. Cross-wire two of them and they keep each other in place, so the bit survives without any refresh as long as power stays on.
:::

## The idea, more precisely

Cross-couple two NOR or NAND gates and the loop settles into one of two states and stays there, the [[flip-flop|SR latch]] with set and reset inputs. Put a gate in front that passes the data input only when the enable is high and you have the D latch used in real designs. Its behaviour is level sensitive: it depends on the level of the enable, not an edge. While enable is high a change propagates to the output after the gate delay; while it is low the output is frozen. That transparency makes latches cheap and, in a large design, awkward to reason about.

## A concrete example

A D latch built from four NAND gates: raise enable and drive D to 1, and Q follows to 1 after about 40 ps, the gate delay. Change D to 0 while enable is still high and Q follows to 0. Drop enable and Q holds its value, drawing only leakage current. Wire two such latches back to back with opposite enables and you have a master-slave [[flip-flop]], which samples only on the clock edge and gives the clean, edge-triggered behaviour the rest of the chip prefers.

## Where you meet it

Latches are the storage in the fastest register files, where a designer wants the shortest path and will accept a transparent timing style. The classic Pentium 4 used a latch-based design. You also meet them whenever synthesis warns about an inferred latch: write a case statement that does not assign the output on every branch, and the tool quietly builds a memory you did not intend, one that holds a stale value.

## What people get wrong

A latch is not a flip-flop, though the words get swapped. A [[flip-flop]] copies its input only at an edge and holds it the rest of the time, while a latch is open for a whole half cycle, which is why an all-latch design is hard to make timing-safe: a change can ripple through several of them in one gulp. A latch is also not a register, though a row of them can act as one.

## The first principle

A latch exists because a bit must survive after the input that set it is gone. Feedback is the cheapest way: a wire loops a signal back into the gate that produced it, and the loop holds its value with nothing but the supply. Memory by self-reference is the first principle, and every flip-flop, register and cache cell above it is that same loop dressed in a timing convention that makes it easy to build with.

## Related terms

- [[flip-flop]]
- [[register]]
- [[clock]]
- [[metastability]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Bits and gates](/foundations/bits-and-gates)
