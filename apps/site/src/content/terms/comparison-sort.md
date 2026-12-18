---
tier: working
domain: algorithms and data structures
kind: mechanism
related: [time complexity, big o, worst case, heap]
last_reviewed: 2026-12-18
---

A sort that learns only by comparing pairs of elements. The best any of them can do is time proportional to n log n.

## In plain terms

:::plain[In plain terms]
A [[comparison sort]] decides order only by asking which of two items comes first. It never reads the values directly, just the answer to that one kind of question. That restriction sets a floor: no such sort can do better than about n log n comparisons. Quicksort, merge sort and heapsort all live within that bound, which is why they are the workhorses in every standard library.
:::

## A concrete example

Sorting a million items takes about twenty million comparisons, since n times log base two of n is close to that. Merge sort guarantees that bound in the worst case and needs extra memory for the merge. Quicksort hits it on average but can fall to n squared if the pivots go badly, which is why real implementations add safeguards. A counting sort escapes the floor entirely by never comparing, but only when the values come from a small, known range.

## Where you meet it

You meet comparison sorts behind every `sort()` in a standard library, and behind the `ORDER BY` of a database that has to sort rows in memory. The n log n floor explains why sorting a large file costs what it costs and why a sort that looks quadratic in a profile is worth a second look. It is the cleanest example of a [[time complexity]] bound that holds for every algorithm of its kind, not just one.

## Related terms

- [[time complexity]]
- [[big o]]
- [[worst case]]
- [[heap]]

## Used in

- [38 Algorithms and data structures](/software/algorithms-and-data-structures)
- [39 Complexity and the cost of code](/software/complexity)
