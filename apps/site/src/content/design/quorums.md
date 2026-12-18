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

Dropping the arithmetic is the trap: overlap is lost when R plus W is at most N, not from a small W alone. With three replicas, a read of all three and a write of one still overlap, but drop the read to one and a read can miss the newest write. Keep R plus W above N.

Quorums also need a rule for two equal versions. Without a tie-breaker such as a version number and a node id, two replicas can disagree and neither is clearly newer.

## Check yourself

:::check[Why is the overlap lost when R plus W is at most N?]
A read and a write must share at least one replica to see the latest write. With three replicas, a read of all three and a write of one overlap, but dropping the read to one can miss the newest write. A tie-break rule is needed for two equal versions.
:::
