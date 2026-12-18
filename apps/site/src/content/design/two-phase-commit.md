---
title: Two-phase commit
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 9
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - X/Open, "Distributed Transaction Processing: The XA Specification", 1991
---

[[Two-phase commit]] commits across several nodes atomically, with a prepare phase and a commit phase. It is the classic way to make several participants agree on one outcome, and it is also the classic way to block a cluster when the coordinator dies.

:::plain[In plain terms]
In plain terms, [[two-phase commit]] makes several nodes commit or abort together, with a prepare phase and a commit phase, at the cost of blocking on failure.
:::

## Requirements

- Commit several participants together, all or none.
- Not let a minority decide the outcome.
- Bound how long a participant is blocked waiting for the decision. Ordinary two phase commit cannot guarantee this bound: a prepared participant waits until the decision is available.

## Core entities

- **Coordinator:** the node that drives the two phases.
- **Participant:** a node that prepares and then commits or aborts.
- **Vote:** a participant's yes or no in the prepare phase.
- **In-doubt transaction:** a prepared participant waiting for the decision.

## High-level design

The coordinator asks every participant to prepare. A participant that votes yes locks its rows and waits. If all vote yes, the coordinator commits; if any votes no, it aborts. The second phase tells each participant the outcome, and they release their locks.

A prepared participant cannot decide alone, so it holds its locks until it hears back.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The design assumes the coordinator never dies, which is exactly the case it must survive. A coordinator that crashes can recover and use its durable decision to notify the prepared participants, so blocking lasts only until the decision is available again.

Permanent coordinator loss is the real hazard: with no record of the decision, the prepared participants block indefinitely. This is why 2PC is common inside one database, where the coordinator is recovered, and rare across services, where a [[saga]] or a consensus group is preferred.

## Check yourself

:::check[Why is two-phase commit common inside a database but rare across services?]
The design assumes the coordinator never dies, and permanent coordinator loss blocks the prepared participants indefinitely. Inside one database the coordinator is recovered, so it is safe, and across services a saga or a consensus group is preferred.
:::
