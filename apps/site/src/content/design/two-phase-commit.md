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

:::hurry[In a hurry]
[[Two-phase commit]] commits across several nodes atomically, with a prepare phase and a commit phase. It is the classic way to make several participants agree on one outcome, and it is also the classic way to block a cluster when the coordinator dies. The coordinator asks every participant to prepare; a participant that votes yes locks its rows and waits, unable to decide alone. If all vote yes, the coordinator commits, and if any votes no, it aborts, and the second phase tells each participant the outcome so they release their locks. The design assumes the coordinator never dies, which is exactly the case it must survive. A coordinator that crashes can recover and use its durable decision to notify the prepared participants, so blocking lasts only until the decision is available again. Permanent coordinator loss is the real hazard: with no record of the decision, the prepared participants block indefinitely, which is why this is common inside one database and rare across services.
:::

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

:::beginner[Like I'm new]
Think of a group of shops that agree to either all take part in a deal or none do. One shop acts as the organizer. It calls each shop and asks, are you ready? Each shop that says yes puts the items aside and cannot back out on its own; it just waits. If every shop says yes, the organizer calls back and says go; if any says no, it says stop, and the shops undo what they set aside. That is two-phase commit: prepare, then commit or abort.

The first idea is why a shop cannot decide on its own once it has said yes. If one impatient shop went ahead and finished while the others were still deciding, and the organizer then said stop, the deal would be half-done with no way back. So a prepared shop holds its items and waits, which is the whole point of the blocking.

The second idea is where the danger lives: the organizer. If it dies right after collecting the yeses, every shop is left holding items with no one to tell them the outcome. That is not a clean stop; it is a freeze, and the shops are stuck until they hear.

The third idea is why this is fine in one place and risky across many. Inside a single database, the organizer can be restarted and it remembers the decision, so the freeze is short. Across separate companies, the organizer might never come back, and then the shops wait forever. So across services people reach for a plan of small steps with undo actions, rather than one big freeze-prone handshake. The one idea: prepare then commit, but know that a lost organizer can leave everyone waiting.
:::

The design assumes the coordinator never dies, which is exactly the case it must survive. A coordinator that crashes can recover and use its durable decision to notify the prepared participants, so blocking lasts only until the decision is available again.

Permanent coordinator loss is the real hazard: with no record of the decision, the prepared participants block indefinitely. This is why 2PC is common inside one database, where the coordinator is recovered, and rare across services, where a [[saga]] or a consensus group is preferred.

## Check yourself

:::check[Why is two-phase commit common inside a database but rare across services?]
The design assumes the coordinator never dies, and permanent coordinator loss blocks the prepared participants indefinitely. Inside one database the coordinator is recovered, so it is safe, and across services a saga or a consensus group is preferred.
:::

:::quiz[What does two-phase commit assume about its coordinator?]
+ That it never dies, because a lost coordinator blocks the prepared participants
- That it can be restarted at any time with no effect
- That any participant can take over the coordinator role
! The prepared participants wait on the coordinator, so permanent coordinator loss blocks them. Inside one database the coordinator is recovered, which is why 2PC is safe there.
:::
