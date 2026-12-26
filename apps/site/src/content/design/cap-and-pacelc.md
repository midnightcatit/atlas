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

:::hurry[In a hurry]
CAP says that when a network splits, a distributed system keeps consistency or availability, not both, and the choice is made per product before the first request. A CP store refuses the minority so the copies cannot diverge and pays with availability during the split; an AP store keeps answering and accepts that copies may differ until they reconcile. [[PACELC]] adds the quieter, everyday half: even with no split, a stronger read waits for a quorum and pays the round trip, while a weaker read answers from one node and returns sooner. The common mistake is treating CAP as always on, so teams argue about it on a healthy day. It only bites during a partition; the rest of the time the real dial is latency against consistency. The trade-off is decided per query as well as per product, so fix the partition behaviour first, because that promise cannot be walked back, then tune the everyday latency.
:::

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


:::beginner[Like I'm new]
When several machines hold copies of the same data, two things can go wrong. They can disagree about the latest value, or they can stop answering. CAP is the rule that, when the network between them breaks, you cannot have both: a system either keeps answering while the copies disagree, or it refuses to answer so the copies cannot drift apart. You have to pick, and the pick is a promise that lasts.

If a system chooses to keep answering, then during a break two copies can move apart, and a reader might get an older value; it settles this later once the network heals. If it chooses to refuse, a reader on the cut-off side gets an error, but no one sees a value that is not the latest. Neither is wrong; the mistake is not deciding, or assuming a store gives a guarantee it does not.

The less obvious half is what happens the rest of the time, when the network is fine. Even then, a stronger promise costs a wait: to be sure a value is the newest you may have to ask several machines, which takes a round trip, while a weaker read can answer from any one machine and return sooner. So the everyday trade is speed against certainty, and it is tuned per request. Think of two clocks in two rooms: keeping them exactly in step means checking both before you trust the time, which is slower, while trusting one is quicker but can be wrong. The one idea to carry: decide what a break should do first, then trade speed for certainty the rest of the time.
:::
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

:::quiz[What does PACELC add to CAP?]
+ It covers the normal case too: else, trade latency against consistency
- It removes the partition trade-off
- It says availability always wins
! CAP describes the partition case. PACELC adds the everyday choice between latency and consistency when there is no partition.
:::
