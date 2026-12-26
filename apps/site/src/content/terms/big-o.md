---
tier: working
domain: algorithms and data structures
kind: concept
related: [time complexity, asymptotic, constant factor, worst case]
last_reviewed: 2026-12-18
---

A notation for the upper bound on how a cost grows with input size, written O(...), keeping only the fastest-growing term and dropping constants.

## In plain terms

:::plain[In plain terms]
[[Big O]] describes the shape of the growth, not the exact time. It keeps only the part that grows fastest as the input gets larger and throws away the constant multipliers. It answers one question: if I double the size of the input, does the work stay about the same, double, quadruple, or worse? The shape matters more than the number once the input is large.
:::

## A concrete example

Looking up an item in a sorted list of a million entries by halving the range each time takes about 20 steps, written O(log n). Scanning the whole list to find it is O(n), a million steps. Comparing every pair of entries to find the closest is O(n squared), a trillion steps. All three are fast on ten items; the shapes pull apart only as n grows, which is exactly what the notation is for.

## Where you meet it

You meet Big O in algorithm choice and in code review, where "this loop is O(n squared)" explains why a page slows down as data grows. Databases print it in query plans, and a hash lookup is O(1) while a sorted tree is O(log n). The notation is a shorthand for [[time complexity]] that lets two people agree on the shape of a cost without arguing about the machine, the language, or the constants behind it.

## Related terms

- [[time complexity]]
- [[asymptotic]]
- [[constant factor]]
- [[worst case]]

## Used in

- [43 Complexity and the cost of code](/software/complexity)
