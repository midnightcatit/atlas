---
title: Quorums
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapters 5 and 9
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - Amazon DynamoDB documentation, "Read consistency"
---

A quorum is a majority of the copies. Require a majority to accept a write, and ask a majority on a read, and the two sets must overlap on at least one current copy. That overlap is what turns unreliable nodes into a store you can trust.

:::hurry[In a hurry]
A quorum is a majority of the copies. Require a majority to accept a write and ask a majority on a read, and the two sets must overlap on at least one current copy, which is what turns unreliable nodes into a store you can trust. Pick a read quorum R and a write quorum W over N replicas so that R plus W is greater than N. A write waits for W copies, and a read asks R and returns the newest version it sees. Because the sets overlap, the read meets at least one copy of the latest write. Sizing both to a majority is the common choice, and it keeps the overlap true when nodes fail. The trap is dropping the arithmetic: overlap is lost when R plus W is at most N, not from a small W alone. With three replicas, a read of all three and a write of one still overlap, but drop the read to one and a read can miss the newest write. Quorums also need a tie-break for two equal versions, such as a version number and a node id, or two replicas can disagree and neither is clearly newer.
:::

:::plain[In plain terms]
In plain terms, a [[quorum]] is a majority of the copies. A write waits for a majority and a read asks a majority, so the two sets overlap on the latest value.
:::

## Requirements

- Let a write count only once enough copies have it, so a minority cannot decide alone.
- Let a read see the latest write by asking enough copies.
- Keep working when some nodes are down, as long as a majority remain.

## Core entities

- **Replica:** one copy of the data.
- **Read quorum:** how many replicas a read must ask.
- **Write quorum:** how many replicas must store a write.
- **Version:** the stamp that lets a reader pick the newest copy.

## High-level design

Pick a read quorum R and a write quorum W over N replicas so that R plus W is greater than N. A write waits for W copies, a read asks R and returns the newest version it sees. Because the two sets overlap, the read meets at least one copy of the latest write.

Sizing both to a majority is the common choice, and it keeps the overlap true when nodes fail.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Imagine a group of people who each keep a copy of the same notebook, and a rule for keeping the copies in step. You do not trust any single person, because one might be asleep or wrong. Instead, you make a change count only once most of them have written it down, and you read by asking most of them. That is a quorum, and the reason it works is simple arithmetic.

The first idea is the overlap. If writing needs more than half the copies and reading asks more than half, the two groups must share at least one person. That one person has the latest change, so the reader sees it. The sets cannot miss each other, because together they are bigger than the whole group.

The second idea is how to size the two halves. The common choice is to make both a majority, and that keeps the overlap even when some people are away. But the rule is really about the sum: write count plus read count must beat the total. You can write to just one copy if you read from all of them, and you can read from just one if you write to all.

The trap is losing that sum by accident. With three copies, reading all three and writing one still works; lower the read to one and now a read can miss the newest write, because a single copy it asks might be the one that has not caught up.

The last idea is ties. Two copies can hold different versions with the same number, and then neither is clearly newer. So each copy also carries a mark, like its own name, and the higher mark wins. The one idea: make writing and reading overlap, keep their counts summing above the total, and break ties with a rule.
:::

Dropping the arithmetic is the trap: overlap is lost when R plus W is at most N, not from a small W alone. With three replicas, a read of all three and a write of one still overlap, but drop the read to one and a read can miss the newest write. Keep R plus W above N.

Quorums also need a rule for two equal versions. Without a tie-breaker such as a version number and a node id, two replicas can disagree and neither is clearly newer.

## Check yourself

:::check[Why is the overlap lost when R plus W is at most N?]
A read and a write must share at least one replica to see the latest write. With three replicas, a read of all three and a write of one overlap, but dropping the read to one can miss the newest write. A tie-break rule is needed for two equal versions.
:::

:::quiz[What does lowering the write quorum buy?]
+ Write availability, at the cost of reads that may have to reconcile concurrent versions
- Stronger consistency with no trade-off
- Faster reads with no trade-off
! A smaller write quorum lets a write succeed with fewer replicas, so it survives more failures, but a read may then meet a stale replica or two conflicting versions.
:::
