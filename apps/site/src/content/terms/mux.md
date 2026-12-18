---
tier: deep
domain: hardware
kind: mechanism
related: [decoder, truth-table, finite-state-machine]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

A [[multiplexer]]: a selector that forwards one of several inputs, chosen by some select bits.

## In plain terms

:::plain[In plain terms]
A [[mux]] is a switch with several inputs and one output. Select lines tell it which input to connect to the output. Give it two data inputs and one select bit and it forwards A when the select is 0 and B when it is 1, like a railroad switch sending a train down one of two tracks. Widen the select and it picks among four, eight, or more inputs.
:::

## The idea, more precisely

A mux is built from AND and OR gates: each input is ANDed with a signal that is 1 only for its select code and 0 otherwise, and the results are ORed together. The select bits are decoded, so exactly one AND term is live at a time, which is why the output always equals exactly one input. A 2-to-1 mux is `out = (a AND NOT s) OR (b AND s)`, two or three gates. A 4-to-1 mux needs two select bits and about a dozen gates, and a wide mux is often built as a tree of 2-to-1 muxes, trading depth for size. It is the hardware form of `?:`.

## A concrete example

A 32-bit ALU that must choose between add, subtract, AND and OR results uses a 4-to-1 mux on each of its 32 output bits, so 32 muxes driven by the [[opcode]]. Each mux is a handful of gates, so the selection costs a small but real slice of the critical path, maybe 20 to 30 ps on a modern process. A CPU uses muxes everywhere: to pick the next program counter between sequential, branch and jump, to forward a result between pipeline stages, and to select the source register for each operand.

## Where you meet it

You meet the mux in every processor datapath, where it decides which value goes where, and in an [[FPGA]], where a lookup table is essentially a small mux tree that can implement any function of its inputs. In networking, a multiplexer combines several streams onto one shared link. In software the idea appears as a branch-free select: an expression that picks between two values without a conditional jump, which a compiler turns into a conditional move.

## What people get wrong

A mux and a [[decoder]] are different parts that work together: the decoder turns a binary number into one active line, and the mux uses those lines to pick an input. People also think a wide mux is as fast as a narrow one, but a 16-to-1 mux is deeper and slower than a 2-to-1. And a mux is not a bus: a bus carries one value to many places.

## The first principle

A mux exists because a machine constantly has to choose, and choice in hardware is cheap if you make it explicit. Rather than build separate logic for each combination of conditions, you gather the candidates on the inputs and let a few select bits pick one, and the whole thing is a fixed function of its inputs. Selecting is a primitive as basic as adding, and with it you can describe a datapath as values flowing through switches instead of a tangle of gates.

## Related terms

- [[decoder]]
- [[truth table]]
- [[finite state machine]]

## Used in

- [Combinational logic](/foundations/combinational-logic)
- [Instruction set architecture](/foundations/instruction-set-architecture)
