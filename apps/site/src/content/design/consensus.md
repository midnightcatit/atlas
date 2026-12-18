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
