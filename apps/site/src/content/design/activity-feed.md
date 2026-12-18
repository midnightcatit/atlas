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
