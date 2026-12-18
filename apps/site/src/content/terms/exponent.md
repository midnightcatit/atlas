---
tier: working
domain: quant
related: [significand, ieee 754, machine epsilon, double precision]
last_reviewed: 2026-12-18
---

The field that sets the power of two a floating-point number is scaled by, stored with a bias so it is unsigned.

## In plain terms

:::plain[In plain terms]
A floating-point number is written as a sign, a fraction, and an [[exponent]]. The value is the fraction times two raised to the exponent, so the exponent sets the scale: the same fraction can mean a tiny number or an enormous one depending on it. It is stored with a bias, added before saving, so its bits come out unsigned, and a couple of values are reserved for zero, infinity, and the not-a-number marker.
:::

## A concrete example

A 32-bit float gives eight bits to the exponent and stores it with a bias of 127. An exponent field of 127 means the number sits near one, 128 doubles it, and 126 halves it. The stored range runs from about 10 to the minus 38 up to about 3 times 10 to the 38, beyond which the value overflows to infinity. The all-zero exponent is reserved for zero and for tiny denormal numbers near the bottom of the range.

## Where you meet it

You meet the exponent in every [[IEEE 754]] float, which is the format behind the numbers in every language, and in numerical work where the scale of a computation decides whether it stays accurate. Adding a small number to a large one can lose the small one entirely, because the exponent has to line them up first and the fraction has only so many bits. That single fact drives most of the advice about stable summation and rescaling.

## Related terms

- [[significand]]
- [[ieee 754]]
- [[machine epsilon]]
- [[double precision]]

## Used in

- [28 Numerical methods and floating point](/quant/numerical-methods)
