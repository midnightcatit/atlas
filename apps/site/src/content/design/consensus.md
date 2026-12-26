---
title: Consensus
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 9
  - Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)", 2014
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
---

Consensus gets a set of unreliable nodes to agree on one value or one order. It is the machinery under [[leader election]] and the [[replicated log]], and it is what lets a group of machines behave like one that does not lose data.

:::hurry[In a hurry]
Consensus gets a set of unreliable nodes to agree on one value or one order, even when some are slow or dead, and it is the basis of leader election and the replicated log. The usual shape is a leader that proposes, a majority that accepts, and a log that records the agreed order; a value is committed once a majority has it, so a minority cannot change it alone. A term number rejects a leader that has been superseded. The safety core is the majority rule: any two majorities overlap on at least one node, so two leaders cannot each commit a conflicting value. The failure that bites is a partition that lets two nodes each believe they lead and both commit, so the log diverges and the copies cannot be merged without discarding one side. The cost is a round trip per commit, because every value waits for a majority, which is why a consensus group stays small, three or five nodes, and off the request hot path.
:::

:::plain[In plain terms]
In plain terms, [[consensus]] gets a set of unreliable nodes to agree on one value or one order, which is what leader election and the [[replicated log]] are built on.
:::

## Requirements

- Make every node agree on the same sequence of values, even when some are slow or dead.
- Stay safe under a network partition, so two sides never both commit.
- Make progress as long as a majority of nodes are reachable.

## Core entities

- **Leader:** the node that proposes the order.
- **Term:** the generation number that marks a leader's reign.
- **Log:** the ordered list of agreed values.
- **Commit index:** how far the log is agreed and safe to apply.

## High-level design


:::beginner[Like I'm new]
Consensus is how a group of machines agrees on something when any of them might be slow or broken. A single machine has one order for everything it does, for free. A group does not: two halves that lose contact can each carry on and end up with different answers, and there is no clean way to merge them afterwards. Consensus is the machinery that gives the group a single order anyway.

The usual way is to elect one node as the leader. The leader decides the order, writes each decision into a shared log, and counts a decision as final only once a majority of the nodes have a copy of it. Because any two majorities of the same group share at least one node, two leaders cannot both push through conflicting decisions. A number, the term, rises with each election, so a leader that has been replaced can be told to stand down.

That majority rule is also the cost: every decision waits for a round trip to a majority, which is slower than writing to one machine. So the group is kept small, three or five nodes, and it is used for the few decisions that must be agreed, like who is in charge or what the configuration is, not for ordinary traffic. Think of a committee where a decision is final only when most members sign it, so two small groups cannot both claim a ruling. The one idea to carry: one leader, a majority to confirm, and a rising term to retire the old leader.
:::
A leader accepts a value, assigns it the next log index, and sends it to the followers. Once a majority has the entry, it is committed, and the leader tells the client. Every node applies the log in the same order, so all of them reach the same state.

A new leader is elected by a majority and carries a higher term, so an old leader is rejected.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Letting any node accept a write seems simpler and is wrong: two partitions can each accept, and the logs diverge with no clean merge. Consensus forces a single order through a majority and a term number, so only one leader can commit at a time.

The cost is latency, because every commit waits for a majority. That is the price of the safety, and it is why consensus groups are small and kept off the hot path where they can be.

## Check yourself

:::check[Why does consensus force a single order through a majority instead of letting any node accept a write?]
Two partitions could each accept and the logs diverge with no clean merge. A majority and a term number make only one leader commit at a time, at the cost of a majority round trip, which is why consensus groups are small and kept off the hot path.
:::

:::quiz[Why are consensus groups kept small and off the hot path?]
+ Every decision needs a majority round trip, so the group is a coordination point, not a data path
- A large group cannot elect a leader
- The log cannot hold more than a few nodes
! A commit waits for a majority, so the group is used for ordering and membership while bulk data stays elsewhere.
:::
