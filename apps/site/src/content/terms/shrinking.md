---
tier: working
domain: software engineering
kind: mechanism
related: [property test, fuzz test, counterexample, fuzzer]
last_reviewed: 2026-12-18
---

Reducing a failing input step by step to the smallest one that still fails, so the bug is easy to see.

## In plain terms

:::plain[In plain terms]
Shrinking is what a property-based test does after it finds an input that fails: it tries smaller and simpler versions of that input, keeping any that still fail, until it reaches a minimal case. The result is a small reproduction that shows the bug clearly, instead of a random 500-element list where one value is the problem. It is the difference between "this failed" and "this one value is the bug".
:::

## A concrete example

A [[property test|property test]] generates a random list of 500 integers that breaks a sort function. The shrinker tries removing elements, halves the list, and lowers values, each time checking the property still fails. It ends with the two-element list [3, -1], which shows at a glance that negative numbers break the comparison. Instead of debugging 500 values, the developer has the exact failing case.

## Where you meet it

You meet shrinking in property-testing libraries: Hypothesis for Python, QuickCheck for Haskell, fast-check for JavaScript, proptest for Rust and jqwik for Java. It runs automatically after a failure and prints the minimal example, which the developer then turns into a permanent [[regression test]].

## Related terms

- [[property test]]
- [[fuzz test]]
- [[counterexample]]
- [[fuzzer]]

## Used in

- [Testing and correctness](/software/testing-and-correctness)
