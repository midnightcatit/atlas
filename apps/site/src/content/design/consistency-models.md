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

:::hurry[In a hurry]
A consistency model is the contract a system makes about what a reader is allowed to see: whether a read can be stale, out of order, or always current. The common ones form a ladder. Linearizable behaves as if there is one copy; causal never shows an effect before its cause; [[read-your-writes]] shows you your own last write even from another replica; eventual promises only that copies converge once writes stop. Strength costs latency and availability, so the useful choice is per query, not per system: one call can ask for a strongly consistent read and the next a cheap eventually consistent one. The failure that bites is a user who saves a profile, is routed to a lagging replica on the next request, and sees the old value, so they save again and again on stale data. The point is to name the weakest model the product can tolerate, write it into the API, and route reads to match it, rather than saying strong consistency and leaving every caller to guess.
:::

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


:::beginner[Like I'm new]
When several copies of the same data live on different machines, a reader can get different answers depending on which copy it reaches. A consistency model is the promise that says what a reader is allowed to see, so a caller knows what it may assume instead of finding out the hard way.

The promises form a ladder from strongest to weakest. The strongest says every read looks as if there were only one copy and it is always the newest, which is what people picture by default. A middle rung says you will never see an effect before its cause, so a reply never appears before the message it answers. A weaker one says you will at least see your own last change, even if you are sent to a different copy. The weakest says only that, if everyone stops writing, the copies will eventually agree. Each step down is cheaper and faster, and each gives up a guarantee.

The catch is that a store saying it is eventually consistent and nothing more leaves every caller guessing, and a wrong guess shows up as a strange bug the store never warned about. So the model belongs in the contract: name the weakest promise the product can live with, and send reads to copies that keep it. Think of checking a bank balance at two different branches: if they can disagree for a few minutes, you want to know that before you rely on the number. The one idea to carry: pick the weakest promise that still keeps the product correct, and say so out loud.
:::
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

:::quiz[What does naming a consistency model in the API give a caller?]
+ A stated assumption, so a read can be routed to a replica or a primary to match it
- A guarantee that every read is the latest write
- A way to skip replication
! A named model is a contract: the caller knows what a read may return, and the system routes reads to meet it.
:::
