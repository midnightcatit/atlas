---
title: Consensus
last_reviewed: 2026-12-26
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 9
  - Diego Ongaro and John Ousterhout, "In Search of an Understandable Consensus Algorithm (Raft)", 2014
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
---

Consensus gets a set of unreliable nodes to agree on one value or one order. The concept, a leader and a majority and a term, is one page, [distributed systems](/software/distributed-systems). This page is the applied design: the parts, the requirements, where the group sits, and the failure a partition causes.

:::hurry[In a hurry]
[[consensus]] gets a set of unreliable nodes to agree on one value or one order, the machinery under [[leader election]] and the [[replicated log]]. The concept, a leader, a majority to confirm, and a term to retire an old leader, lives in [distributed systems](/software/distributed-systems); this page is the design you build on it. The parts are a leader that proposes the order, a term that marks its reign, a log of agreed values, and a commit index that says how far the log is safe to apply. The requirements are three: every node agrees on the same sequence, a partition never lets two sides both commit, and the group makes progress while a majority is reachable. The design turns on where you put it: a small group that holds the decisions that must be agreed, not the user traffic. The one thing to design against is a partition that lets two nodes each believe they lead. The rules that make it safe, the majority and the term, are in the home module. What is applied here is the part list, the requirements, and where the group sits.
:::

:::plain[In plain terms]
[[consensus]] gets a set of unreliable nodes to agree on one value or one order, which is what [[leader election]] and the [[replicated log]] are built on. The concept is in [distributed systems](/software/distributed-systems); this page is the applied design on top of it.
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

A leader accepts a value, assigns it the next log index, and sends it to the followers. Once a majority has the entry, it is committed, and the leader tells the client. Every node applies the log in the same order, so all of them reach the same state. A new leader is elected by a majority and carries a higher term, so an old leader is rejected.

The mechanism that makes this safe, the majority rule and the term, is in [distributed systems](/software/distributed-systems).

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Consensus is how a group of machines agrees on something when any of them might be slow or broken. The general idea, one leader, a majority to confirm, and a term to retire an old leader, is in [distributed systems](/software/distributed-systems). This page is the design on top of it.

The parts are these. A leader proposes the order. A term is the generation number that marks a leader's reign. The log is the ordered list of agreed values. The commit index says how far the log is agreed and safe to apply. The requirements are three: every node applies the same sequence, a partition never lets two sides both commit, and the group makes progress while a majority is reachable.

The design turns on where you put consensus, not how it works inside. Every decision waits for a round trip to a majority, so it is slower than writing to one machine. That is why a consensus group stays small, three or five nodes, and stays off the request hot path: it holds the few decisions that must be agreed, like who is in charge or what the configuration is, while the bulk of the data lives elsewhere. The failure to design against is a partition that lets two nodes each believe they lead and both commit, so the logs diverge with no clean merge.

The rules that make it safe, the majority rule and the term number, are in the home module. The one idea here: one leader, a majority to confirm, and a group kept small and off the hot path.
:::

The leader is the only writer, so it accepts a value, assigns the next log index, and sends it to the followers; once a majority has the entry, it is committed and applied in order. Keeping the group small and off the hot path is the applied decision here; the rules that make two leaders impossible are in [distributed systems](/software/distributed-systems).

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
