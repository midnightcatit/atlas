---
title: CAP and PACELC
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Eric Brewer, "CAP Twelve Years Later", 2012
  - Daniel Abadi, "Consistency Tradeoffs in Modern Distributed Database System Design", 2012
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 9
---

CAP says that when the network splits, a system keeps consistency or availability, not both. [[PACELC]] adds the quieter half: even with no split, a system still trades latency against consistency. Together they are the frame for every distributed store choice.

:::plain[In plain terms]
In plain terms, the [[cap theorem]] says a split network forces a choice between consistency and availability, and [[pacelc]] adds that with no split you still trade latency against consistency.
:::

## Requirements

- Decide, per product, what the system does during a partition.
- Decide, per query, how much latency to pay for a stronger promise.
- Make the choice explicit, so no one assumes a guarantee the store does not give.

## Core entities

- **Partition:** a network split that cuts nodes off from each other.
- **Consistency:** here, every node agrees on the latest value.
- **Availability:** here, every node still answers.
- **Latency:** the time a stronger promise adds, usually a quorum wait.

## High-level design

During a partition, an AP system keeps answering and accepts that copies may differ; a CP system refuses the minority so the copies cannot diverge. When the network is healthy, the trade does not vanish: a stronger read waits for a quorum and pays the round trip, a weaker read answers from one node and returns sooner.

The letter pair names both moments: the partition choice, and the everyday choice.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The common mistake is reading CAP as always on, so teams argue about it on a healthy day when nothing is partitioned. CAP only bites during a split; the rest of the time the real choice is latency against consistency.

Decide the partition behaviour first, because it is the promise you cannot walk back, then tune the everyday latency per query.

## Check yourself

:::check[Why is CAP the wrong question on a healthy day?]
CAP only bites during a partition. The rest of the time the real trade is latency against consistency. Decide the partition behaviour first, because it is the promise you cannot walk back, then tune the everyday latency per query.
:::
