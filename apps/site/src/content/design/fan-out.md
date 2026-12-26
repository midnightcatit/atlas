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

:::hurry[In a hurry]
[[Fan-out]] is how a post reaches the timelines of everyone who follows the author. On write, the post is pushed into each follower's timeline as it is created, so the common operation, the read, becomes a single lookup. On read, the timeline is assembled from the followed authors when the feed opens, which is cheap to write and slow to read for someone who follows many people. The failure that bites is the celebrity: one post from an account with millions of followers fans out to millions of timelines at once and saturates the write path, so the feed stalls for everyone. The answer is a hybrid, push for ordinary accounts and pull and merge for the few with millions of followers, with a cap on the fan-out that decides which path an account takes. The trade-off is two code paths that have to stay consistent, and a read path that merges a ranked slice with the raw feed so a fresh post is not missed.
:::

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


:::beginner[Like I'm new]
A feed has to show a person the posts of everyone they follow, in some sensible order. There are two ways to build it, and the choice is about when the work happens.

The first way does the work when a post is made: the post is copied into the feed of every follower right away. Then opening the feed is just reading a list that is already there, which is fast, and most people read far more often than they post, so this suits the common case. The catch is a very popular account: one post from someone with millions of followers has to be copied into millions of feeds at once, which can overwhelm the system.

The second way does the work when the feed is opened: it gathers the recent posts of everyone the person follows and combines them on the spot. That is cheap when a post is made and slow when the feed is opened, especially if the reader follows many people. Real systems use both: the first way for ordinary accounts and the second for the few huge ones, with a cutoff that decides which an account gets. Think of a notice going up on a board: for a small group you copy it into each person's pigeonhole, but for a broadcast to everyone you leave one copy on the board and let people look. The one idea to carry: push for the many, pull for the few, and choose the cutoff with care.
:::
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

:::quiz[What does fan-out on write do?]
+ Pushes a new item into every follower's timeline at write time, so reads are cheap
- Pulls each follower's timeline at read time
- Stores one shared timeline for all followers
! Fan-out on write makes the read cheap but the write expensive, which is why a very large account is pulled at read time instead.
:::
