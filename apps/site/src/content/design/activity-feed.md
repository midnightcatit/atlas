---
title: Design an activity feed
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Strava Engineering, "How Strava Scales", 2019
  - Nathan Bronson et al., "TAO", USENIX ATC, 2013
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
---

An activity feed ingests activities, such as runs or rides, and shows a social feed and leaderboards over them. It is a news feed with a computation on the write: each activity carries numbers, so the feed shows not just "Alice ran" but the distance, the pace, and where she ranks this week. The feed and the leaderboards are two views of the same stream.

:::hurry[In a hurry]
An activity feed takes recorded efforts, like runs and rides, and shows two things over them: a follower feed, newest first, and weekly and all-time leaderboards. Both are built from one stream. Each activity is written once and published as an event to a [[distributed log]], and two consumers read that same log. A [[fan-out]] worker adds a reference to the activity into each follower's feed, so a feed read is a quick lookup and not a search. A [[stream processing]] job updates the leaderboard totals, so a rank query reads an aggregate rather than scanning activities, which makes the leaderboard a [[materialized view]]. The hard part is the burst: when thousands finish a race at once the stream backs up, both views lag, and rank ties jump between reads unless they break on a stable key. The trade-off is accepted on purpose. The feed is kept fresh, and the leaderboard is allowed to trail it by a few seconds, because a rank a few seconds stale is invisible to a reader.
:::

:::plain[In plain terms]
People record a run or a ride, and their friends see it in a feed with the stats. There is also a leaderboard, so the system has to add up everyone's numbers over a week. Both the feed and the leaderboard are built from the same stream of activities, one item at a time.
:::

## Requirements

- Ingest an activity with metrics: distance, duration, pace, route.
- Show a follower feed of activities, newest first.
- Maintain weekly and all-time leaderboards over the metrics.
- Rank and filter, so a feed is not just chronological.
- Handle a burst when many people finish at once, such as a race.

Below the line: segments, kudos, comments, and privacy controls. Activities are append-only, so the design is a stream feeding a feed and a set of aggregates. The leaderboard is a [[materialized view]], and freshness of seconds is fine.

## Core entities

- **Activity:** one recorded effort, with metrics and an owner.
- **Metric:** a number on an activity, such as distance or moving time.
- **Feed entry:** a reference to an activity in a follower's feed.
- **Leaderboard:** a ranked aggregate over activities for a period.

## API

```http
POST /v1/activities
{ "type": "run", "distance_m": 10000, "duration_s": 2400 }
```

```http
GET /v1/feed?cursor=...
GET /v1/leaderboards/weekly?scope=followers
```

The write carries the metrics; the feed and the leaderboards are reads over them. The leaderboard query returns ranks, computed from the aggregates, not by scanning activities.

## High-level design


:::beginner[Like I'm new]
Start with what the feed is for. People record a run or a ride, and their friends should see it, with the numbers and a place on a leaderboard. So there are two jobs: show each new activity to the people who follow the person who did it, and keep a running total so a board can say who is winning this week. The same activity feeds both.

The way to hold it is one stream. When someone finishes, the system writes the activity once and publishes it to a log, a line of events that other parts can read at their own pace. Two readers follow that log. One copies a short reference to the activity into each follower's feed, so opening a feed is a quick read and not a search. The other adds the numbers into the totals that rank the leaderboard, so asking for a rank is one lookup rather than a scan of every activity ever recorded.

Now picture a race, where a thousand runners cross the line in the same minute. Those events pile into the log, and the readers work through them as fast as they can. The feed catches up quickly, and the leaderboard is allowed to trail it by a few seconds, because nobody can tell whether a rank is a moment old. Ties are settled on a fixed rule, so the order does not flicker between two looks at the board. The one idea to carry: two views, one stream, and a log that absorbs the crowd.
:::
1. The client posts an activity.
2. The service writes it and publishes an `activity.created` event to a [[distributed log]].
3. A [[fan-out]] worker adds a reference to each follower's feed.
4. A [[stream processing]] job consumes the same log and updates the leaderboard aggregates.
5. A feed read merges the materialized feed with a ranked slice; a leaderboard read reads the aggregate.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

One stream feeds two views, which is the design. The feed is a fan-out on write, with the celebrity fallback for the largest accounts. The leaderboards are materialized views: the [[stream processor]] keeps running totals per user per period in a store that answers a rank query, so a leaderboard read never scans activities. The failure that bites is a race: thousands finish at once, the stream backs up, and both the feed and the leaderboard lag. The log absorbs the burst, and the leaderboard is allowed to lag the feed, because a rank a few seconds stale is invisible. Rank ties are broken by a stable key, so the order does not jump between reads.

## Check yourself

:::check[Why does the activity feed fan out on write for ordinary accounts but pull the largest ones at read time?]
A celebrity post would otherwise fan out to millions of timelines in one write burst and stall the feed for everyone. Capping the fan-out and pulling above the cap keeps the write path bounded, while the leaderboard is a materialized view so a rank read never scans the activities.
:::
