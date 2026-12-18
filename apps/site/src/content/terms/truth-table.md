---
tier: working
domain: hardware
related: [sum of products, minterm, karnaugh map, mux]
last_reviewed: 2026-12-18
---

A table listing the output for every combination of inputs. It is the complete description of a combinational circuit.

## In plain terms

:::plain[In plain terms]
A [[truth table]] lists every possible combination of a circuit's inputs and the output for each. For two inputs there are four rows, for three there are eight, and for N inputs there are two to the power N. Because it covers every case, a truth table is a complete and unambiguous description of a combinational circuit, which is any circuit whose output depends only on its current inputs.
:::

## A concrete example

An AND gate with inputs A and B has a truth table of four rows: 0,0 gives 0; 0,1 gives 0; 1,0 gives 0; 1,1 gives 1. A full adder, which adds two bits and a carry in, has three inputs and eight rows, and its outputs are the sum and the carry out. From the table you can write the output as a sum of the rows where it is 1, a form called [[sum of products|sum of products]], which leads straight to gates.

## Where you meet it

You meet truth tables in the first week of a digital logic course, in the specification of a chip's behaviour, and as input to tools that turn a table into gates. A [[Karnaugh map]] is a truth table rearranged so that adjacent rows differ by one bit, which makes simplification visible. Every combinational block, from a [[mux]] to an adder, can be written as one.

## Related terms

- [[sum of products]]
- [[minterm]]
- [[karnaugh map]]
- [[mux]]

## Used in

- [Boolean algebra and combinational logic](/foundations/combinational-logic)
