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

:::hurry[In a hurry]
A transaction groups reads and writes so they all happen or none do. Isolation decides what one transaction sees of another running at the same time. Pick the level by the anomaly your data cannot survive, not by the default, because the levels climb from read-committed to repeatable-read to serializable, each forbidding more anomalies and costing more throughput. The default is often read-committed, which still allows a lost update: two requests read the same balance, both subtract, and both write back, so one debit vanishes. For a counter or a balance, take an explicit row lock or run the check at a serializable level. And keep transactions short, because a long one holds locks and old row versions, and it is the usual cause of a store that slows under a busy hour. The whole point is to pick the isolation the data needs and keep the group of writes small.
:::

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

:::beginner[Like I'm new]
Think of two people updating the same shared bank account at the same cash machines. Each reads the balance, subtracts what they take, and writes the new number back. If they do it at the exact same moment, both read the same starting balance, and one of the two writes erases the other, so money quietly disappears. A transaction is the rule that a group of changes either all takes effect or none does, and the isolation level is how strictly it guards against exactly this kind of clash.

The first idea is the all-or-nothing group. Several changes can be bundled so a crash in the middle leaves nothing half-done. That is the simplest promise, and it stands on its own.

The second idea is that running many at once is the hard part. If the database touched one change at a time, there would be no clashes, but it would be slow. So it runs many at once and picks a level of strictness: weaker levels are faster but let certain odd things happen, and stronger ones forbid more of those odd things and cost more speed.

The third idea is naming the odd thing you cannot live with. For a running total, the deadly one is the lost update above, where one change is silently wiped out. Knowing that, you either make the row wait its turn with a lock, or you run at the strictest level for that one step.

The last idea is keeping the group small. A long bundle holds onto the rows it touched and blocks others, so short bundles are what keep the whole thing from grinding down under load. The one idea: bundle the changes, accept that running many at once needs a strictness setting, and choose it for the mistake you cannot survive.
:::

The default is often read-committed, which still allows a lost update: two requests read the same balance, both subtract, and both write back, so one debit vanishes. For a counter or a balance, take an explicit row lock or run the check at a serializable level.

Keep transactions short. A long transaction holds locks and old row versions, and it is the usual cause of a store that slows under a busy hour.

## Check yourself

:::check[Why does read-committed still allow a lost update?]
Two requests read the same balance, both subtract, and both write back, so one debit vanishes. For a counter or a balance, take an explicit row lock or run the check at a serializable level, and keep the transaction short.
:::

:::quiz[What does serializable isolation add over read-committed?]
+ It rules out lost updates and write skew, so the result is as if the transactions ran one at a time
- It removes the need for locks
- It sends every read to the leader
! Serializable closes the anomalies read-committed allows, at the cost of more blocking or aborts.
:::
