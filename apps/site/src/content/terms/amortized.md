---
tier: working
domain: algorithms and data structures
kind: concept
related: [dynamic array, time complexity, big o, worst case]
references:
  - Cormen, Leiserson, Rivest and Stein, Introduction to Algorithms
last_reviewed: 2026-12-18
---

An average cost per operation over a long run, used when a rare expensive step is spread across many cheap ones.

## In plain terms

:::plain[In plain terms]
Some operations are cheap almost every time and expensive once in a while. Amortized cost is the average over a long run, not the cost of any single call. It is the right lens when the occasional expensive step is paid for by many cheap ones, so that the total divided by the number of operations settles on a small number even though one bad call exists.
:::

## A concrete example

A [[dynamic array]] appends in constant time until it is full, then doubles its capacity and copies every element across. That one append costs as much as N copies, which looks terrible. But over N appends there are only about N more copies in total, so the copies per append average to about one. Appending a million items to an empty array moves about two million elements in total, an [[amortized]] cost of two per append, even though the single worst call moved half a million.

## Where you meet it

You meet amortized reasoning in the growable array behind `std::vector`, `ArrayList` and Go slices, in the resize of a [[hash table]], and in the occasional rebalance of a tree. It is why "push is O(1)" is quoted without apology. The idea is the counterweight to the [[worst case]]: a structure can have one slow operation and still be fast on average, and engineers decide which number matters for their workload.

## Related terms

- [[dynamic array]]
- [[time complexity]]
- [[big o]]
- [[worst case]]

## Used in

- [38 Algorithms and data structures](/software/algorithms-and-data-structures)
- [39 Complexity and the cost of code](/software/complexity)
