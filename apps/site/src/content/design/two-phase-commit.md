---
title: Two-phase commit
last_reviewed: 2026-12-16
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 9
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - X/Open, "Distributed Transaction Processing: The XA Specification", 1991
---

Two-phase commit commits across several nodes atomically, with a prepare phase and a commit phase. It is the classic way to make several participants agree on one outcome, and it is also the classic way to block a cluster when the coordinator dies.

## Requirements

- Commit several participants together, all or none.
- Not let a minority decide the outcome.
- Bound how long a participant is blocked waiting for the decision.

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

The design assumes the coordinator never dies, which is exactly the case it must survive. If it dies after some participants commit, the rest stay prepared and blocked, waiting for a decision that never comes. This is why 2PC is common inside one database and rare across services.

Across services, prefer a saga, which trades atomicity for availability, or a consensus group, which recovers the decision.
