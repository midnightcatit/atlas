---
title: Consistency models
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - Kyle Kingsbury, "Jepsen", jepsen.io
---

A [[consistency model]] names the promise a system makes about what a reader sees. Without a name, callers guess, and a guess that is wrong shows as a bug the store never warned about. The model is a contract, and it belongs in the design.

:::plain[In plain terms]
In plain terms, a consistency model is the promise about what a reader sees: [[linearizability]], [[causal consistency]], [[read-your-writes]], or [[eventual consistency]].
:::

## Requirements

- State, in one name, what a reader is allowed to see after a write.
- Give callers a rule they can build on, instead of an unstated assumption.
- Let the system offer more than one model where the cost differs by query.

## Core entities

- **Linearizable:** every read looks like the single latest copy.
- **Causal:** a reader never sees an effect before its cause.
- **Read-your-writes:** a reader sees its own last write.
- **Eventual:** copies converge once writes stop.

## High-level design

The models form a ladder from strongest to weakest. Linearizable reads behave as if there were one copy. Causal keeps cause before effect. Read-your-writes keeps a user's own change visible. Eventual promises only that the copies agree if writes stop.

Weaker models cost less latency and allow more availability, so a store often offers several and lets each call choose.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The naive move is to say "strongly consistent" and name nothing, so nobody knows the guarantee. Name the weakest model the product can tolerate, then route reads to match: a profile edit reads from the primary for a short window, a feed reads from a replica.

Write the model into the API contract. If a caller cannot tell what it may assume, the model is not a model, it is a hope.

## Check yourself

:::check[Why name the weakest consistency model the product can tolerate rather than saying strongly consistent?]
A named model tells each caller what it may assume, so reads can be routed to match, a primary for a fresh read and a replica for a feed. Naming nothing is a hope, not a contract, and the model belongs in the API.
:::
