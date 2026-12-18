---
title: Design an ad click aggregator
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
  - Nathan Marz and James Warren, Big Data, Manning, 2015
  - Google, "Lambda and Kappa architectures", 2014
---

An ad click aggregator counts and bills billions of ad clicks in near real time. The clicks arrive as a firehose, and the output is money: advertisers are billed on the count, so the numbers must be right and must be reproducible. The design is a stream that counts clicks per ad per window, with the raw events kept so a count can be recomputed.

:::plain[In plain terms]
Every time someone clicks an ad, that click has to be counted and charged to an advertiser. Billions of clicks arrive, and the totals must match the raw records exactly, because they are a bill. The system counts clicks as they arrive and keeps the raw events so a total can be checked.
:::

## Requirements

- Count clicks per ad, per campaign, per time window.
- Produce near-real-time totals for reporting.
- Bill from the totals, so they must be exact and reproducible.
- Handle duplicate clicks, from retries and bots.
- Reprocess when the counting logic changes.

Below the line: attribution windows, fraud filtering, and per-user frequency caps. Clicks are append-only, so the raw stream is the truth and the aggregates are derived. A few seconds of lag is fine; a wrong bill is not.

## Core entities

- **Click:** a raw event with an ad id, a user, a client event id, and a time.
- **Impression:** an ad view, the denominator for a click-through rate.
- **Window:** a time bucket, such as a minute or an hour.
- **Aggregate:** a count per ad per window, the derived number billed.

## API

```http
POST /v1/clicks
{ "event_id": "e_7f2", "ad_id": "a_9", "user": "u_2", "ts": 1797387000 }
```

```http
GET /v1/report?ad_id=a_9&window=hour
{ "clicks": 918273 }
```

The click write appends to the stream. The client supplies `event_id`, so a retry after a lost response is deduped rather than counted twice. The report reads the aggregate, which is derived from the stream, not counted on demand.

## High-level design

1. A click is written to a [[distributed log]] keyed by ad id and a bucket, so a hot ad spreads across partitions and its per-bucket counts merge later.
2. A [[stream processing]] job consumes the log and counts clicks per window.
3. Counts are written to a [[data warehouse]] for fast reporting.
4. The raw events are stored too, so a count can be recomputed.
5. Billing reads the settled aggregates after the window closes.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The raw stream is the truth and the counts are a derived view, so a logic change is a replay, not a correction. Clicks carry an id, and the counter dedupes by it, because a retry must not bill twice; this is [[exactly-once]], an idempotent count over an event id. Late clicks are the hard part: an event can arrive after its window closed, so the window holds a grace period and a late event updates it, and a click later than the grace period is a billing adjustment against the settled window. The failure that bites is a skewed ad, one ad taking a large share of clicks, so the stream is keyed to spread hot ads.

## Check yourself

:::check[Why is the click count a derived view over the raw stream rather than the stored truth?]
Because then a logic change is a replay over the retained events, not a correction to a number. The stream stays the truth, the count is rebuilt from it, and a click id makes the count exactly-once so a retry does not bill twice.
:::
