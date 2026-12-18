---
title: Fan-out on write versus read
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Alex Xu, System Design Interview, 2020, chapter 11
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 1
  - Hello Interview, "Design a News Feed", hellointerview.com/learn/system-design
---

[[Fan-out]] is how a post reaches the timelines of everyone who follows the author. You can push it into each timeline at write time, or assemble the timeline at read time. Neither wins always, so the usual answer is a hybrid.

:::plain[In plain terms]
In plain terms, [[fan-out]] is how a post reaches each follower timeline: push it at write time, or assemble it at read time.
:::

## Requirements

- Deliver a new post to every follower timeline.
- Keep the read fast, since the feed is opened far more than it is written.
- Cope with an author who has millions of followers.

## Core entities

- **Timeline:** the ordered list of posts for one reader.
- **Fan-out:** writing a post into each follower timeline.
- **Pull:** reading the followed authors at feed-open time.

## High-level design

Fan-out on write pushes the post into every follower timeline as it is created, so a read is one lookup. Fan-out on read assembles the timeline from the followed authors when the feed opens, so a write is one insert.

Write is fast to read and heavy for a large account; read is cheap to write and slow for a reader who follows many people.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Pushing for everyone is the trap: one celebrity post fans out to millions of timelines at once and saturates the write path, so the feed stalls for all users. Cap the fan-out at a follower count, and switch accounts above it to pull.

Keep the read fast by merging a small ranked slice with the raw feed, so a fresh post is never missed while the ranking catches up.

## Check yourself

:::check[Why cap the fan-out on write and switch large accounts to pull?]
One celebrity post fans out to millions of timelines at once and saturates the write path, so the feed stalls for all users. Capping the count and pulling above it bounds the write, while a small ranked merge keeps the read fresh.
:::
