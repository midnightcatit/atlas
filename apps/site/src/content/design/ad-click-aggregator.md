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

:::hurry[In a hurry]
An ad click aggregator counts clicks per ad per time window and bills from the totals, so two things must hold: the counts must be right to the click, and they must be reproducible. The raw click stream is the stored truth, and the counts are a derived view built from it, so a change in the counting logic is a replay, not a correction to a number. Each click carries a client event id, and the counter dedupes by it, which is [[exactly-once]] written as an idempotent count: a retry after a lost response does not bill twice. Clicks are keyed by ad and time bucket into a [[distributed log]], so a hot ad spreads across partitions and the per-bucket counts merge later. The hard part is late and skewed input. A click can arrive after its window closed, so the window holds a grace period, and anything later becomes a billing adjustment against the settled total. When one ad takes a large share of the clicks the stream skews, so the key spreads it. The trade-off is a few seconds of lag for a count that can be trusted.
:::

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


:::beginner[Like I'm new]
Click an ad and someone pays for it, so every click has to be counted and charged to the right advertiser. Billions arrive, and the totals have to match the raw records exactly, because the totals are a bill. That is the whole design problem: count fast, and never be wrong.

The way to hold it is to keep the raw clicks and compute the totals from them. Each click is written down once, as its own small record, and a counter reads the line of records and adds each one into the right bucket, which is this ad in this hour. The totals are then a summary of the records and not a separate truth, so if the counting rule ever changes the answer can be worked out again from the same records. Each click also carries a tag that says which click it is, so when the same click is sent twice the counter can tell and count it once.

Two things make it hard. A click can show up late, after its hour is closed and totalled, so the design waits a short grace period before calling an hour final and treats anything after that as an adjustment. And one popular ad can take a huge share of the clicks, which would pile them all on one worker while the others sit idle, so the records are spread by a key and the pieces are added together at the end. The one idea to carry: keep the raw events, derive the totals, and make the count safe to repeat.
:::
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
