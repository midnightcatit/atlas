---
tier: working
domain: quant
kind: mechanism
related: [ieee 754, floating point, machine epsilon, catastrophic cancellation]
last_reviewed: 2026-12-18
---

Replacing an exact result with the nearest representable value, ties to even by default.

## In plain terms

:::plain[In plain terms]
Rounding is what a computer does when a real number has no exact representation in its floating-point format. The result is replaced by the nearest value it can store. The default rule for ties, when a number sits exactly halfway between two representable values, is to round to the one with an even last digit, which avoids a slow upward bias across many operations.
:::

## A concrete example

The value 0.1 has no exact binary form, so it is stored as the nearest double, about 0.10000000000000000555. Adding 0.1 ten times in [[double precision|double precision]] gives about 0.9999999999999999, not 1.0. A tie such as 2.5 rounds to 2 under round-half-to-even, while 3.5 rounds to 4. A system that needs exact cents uses a decimal type instead of a float for this reason.

## Where you meet it

You meet rounding in every floating-point calculation, in the [[ieee 754|IEEE 754]] standard that defines it, and in money code where it is a real problem: prices, taxes and currency conversion need decimal arithmetic because floats lose cents. Languages expose it through functions such as round and Math.round, and databases have a numeric or decimal type for exactly this.

## Related terms

- [[ieee 754]]
- [[floating point]]
- [[machine epsilon]]
- [[catastrophic cancellation]]

## Used in

No module or design uses this term yet.
