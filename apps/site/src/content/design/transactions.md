---
title: Transactions and isolation
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 7
  - PostgreSQL documentation, "Transaction Isolation"
  - Martin Fowler, Patterns of Enterprise Application Architecture, 2003
---

A transaction groups reads and writes so they all happen or none do. Isolation decides what one transaction sees of another running at the same time. Pick the level by the anomaly your data cannot survive, not by the default.

:::plain[In plain terms]
In plain terms, a [[transaction]] groups reads and writes so they all happen or none do, and the [[isolation level]] decides what concurrent transactions see of each other.
:::

## Requirements

- Make a group of reads and writes all-or-nothing, so a crash halfway leaves no half-state.
- Let concurrent transactions run without corrupting each other.
- Let a caller choose how much isolation it needs, because more isolation costs throughput.

## Core entities

- **Transaction:** the unit that commits or aborts as one.
- **Isolation level:** the promise about what concurrent transactions see.
- **Lock:** what one transaction holds so another waits.
- **Snapshot:** the consistent view a transaction reads from.

## High-level design

The database runs many transactions at once. Under a weak level they can interleave and produce anomalies; under a strong level they behave as if run one at a time. Each level names the anomalies it still allows.

The common levels climb from read-committed to repeatable-read to serializable, each forbidding more and costing more.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The default is often read-committed, which still allows a lost update: two requests read the same balance, both subtract, and both write back, so one debit vanishes. For a counter or a balance, take an explicit row lock or run the check at a serializable level.

Keep transactions short. A long transaction holds locks and old row versions, and it is the usual cause of a store that slows under a busy hour.

## Check yourself

:::check[Why does read-committed still allow a lost update?]
Two requests read the same balance, both subtract, and both write back, so one debit vanishes. For a counter or a balance, take an explicit row lock or run the check at a serializable level, and keep the transaction short.
:::
