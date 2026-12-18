---
tier: working
domain: software engineering
kind: concept
related: [assertion, property test, counterexample, regression test]
last_reviewed: 2026-12-18
---

Something that must always be true of a piece of data, enforced in one place, so every caller can rely on it.

## In plain terms

:::plain[In plain terms]
An invariant is something that must always be true of a piece of data. If it holds, every piece of code that receives the data can rely on it without checking again, which removes whole sets of mistakes. The discipline is to enforce it in one place, behind one door, so no caller can break it and no caller has to trust that someone else did.
:::

## A concrete example

A sorted list stays sorted after every insert, so a search is allowed to rely on it and stop early. A bank account balance is never negative, so a transfer function can assume the money is there. In a red-black tree the nodes keep a balance property, and every insert or delete works to restore it before returning. Each is a claim the code makes and then protects, and a test asserts it rather than assuming it holds.

## Where you meet it

You meet invariants in data structures that keep a property across every operation, in database constraints like a unique key or a non-null column, and in well-designed types that make an invalid value impossible to construct. A test can check an invariant over many random inputs, a [[property test|property test]], and a single failing input becomes a [[counterexample]] that names the bug. Enforcing the claim in one place is what lets everything else stay simple.

## Related terms

- [[assertion]]
- [[property test]]
- [[counterexample]]
- [[regression test]]

## Used in

- [40 Software design](/software/software-design)
- [41 Testing and correctness](/software/testing-and-correctness)
