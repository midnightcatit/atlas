---
title: Design a metrics monitoring system
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Prometheus Documentation, "Data model" and "Storage", 2024
  - Ted Dunning and Otmar Ertl, "Computing Extremely Accurate Quantiles Using t-Digests", arXiv:1902.04023, 2019
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
  - Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy, Site Reliability Engineering, O'Reilly, 2016
  - Brendan Gregg, Systems Performance, second edition, 2020
---

A metrics monitoring system takes a firehose of numbers and turns it into answers. The samples arrive fast, millions a second, and each is tiny: a name, a few labels, a value, a time. The questions are over windows and [[percentiles]], such as the ninety-ninth percentile latency of an endpoint over the last five minutes.

:::hurry[In a hurry]
A metrics system turns a firehose of tiny numbers into answers over windows. Each sample is a name, a few labels, a value, and a time, arriving millions of times a second. A series is one metric name plus its labels, and the store is built around series, not rows. The write path never updates: samples are appended to a [[distributed log]] partitioned by series, a [[stream processing]] job consumes it, and it writes compressed chunks to a [[time-series database]]. Reads are range scans and aggregations, so a query fans out to the shards holding the range, merges, and evaluates the expression, which is how a [[percentile]] over the last five minutes is answered without scanning all history. Older data is compacted into coarser rollups, so history stays queryable at lower resolution, and alerts evaluate the same query on a timer. The failure that bites is [[cardinality]]: a label with unbounded values, like a user id or a raw URL, creates one series per value, explodes the index, and makes ingest fall behind while the dashboard goes stale. So cardinality is bounded at ingest and every tenant has a series cap.
:::

:::plain[In plain terms]
Machines report numbers, like requests per second or memory used, over and over. The system stores billions of these and answers questions like "what is the worst-case latency right now". It keeps the recent window hot, rolls old data into coarser summaries, and never lets one query scan all history.
:::

## Requirements

- Ingest samples from many hosts: a metric name, labels, a value, and a timestamp.
- Answer range queries and rollups over a window, including percentiles.
- Alert when a value crosses a threshold for a duration.
- Keep the recent window hot and the history queryable at lower resolution.
- Bound [[cardinality]] so one noisy label cannot sink the system.

Below the line: downsampling, retention tiers, and query federation. Writes are append-only and never updated; reads are range scans and aggregations. The failure that matters is ingest falling behind, not a lost single sample.

## Core entities

- **Sample:** `(series, value, timestamp)`, the atomic fact.
- **Series:** a metric name plus a label set, the identity a query groups by.
- **Chunk:** a compressed block of one series' samples over a time range, the unit stored and scanned.
- **Rollup:** a downsampled series at a coarser interval for older data.
- **Alert rule:** an expression over series, a threshold, and a duration.

## API

Two paths: push or scrape for ingest, and a query language for reads.

```http
POST /api/v1/write
{ "series": "http_latency_bucket{route=/pay,le=0.25}", "value": 812, "ts": 1797387000 }
```

```promql
histogram_quantile(0.99, rate(http_latency_bucket[5m]))
```

Ingest is a stream of small writes; a histogram records a counter per latency bucket, and the query turns those buckets into a percentile over a window. The alert path evaluates the same query on a timer and fires when the condition holds for the configured duration.

## High-level design

1. Agents on each host push samples, or the collector scrapes an endpoint on a timer.
2. Samples land in a [[distributed log]] partitioned by series, which absorbs the burst.
3. A [[stream processing]] job consumes the log, applies rollups, and writes chunks to a [[time-series database]].
4. Recent chunks stay hot; older chunks are compacted into coarser rollups.
5. A query service fans out to the shards holding the range, merges, and evaluates the expression.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a building where every machine sends a short note every few seconds: how busy I am, how much memory I am using. On its own a note is boring. What you want is the shape over time: has the worst request slowed this hour, is memory creeping up. A metrics system is the clerk who collects millions of these notes and can answer those questions fast.

The first idea is what a note is. Each one says which thing it is about, using a name and a few tags, then a number and a time. Everything with the same name and tags is one line, and the clerk thinks in lines, not in a giant pile of loose notes. That matters, because you almost always ask about a line over a window, not about a single note.

The second idea is that notes are only ever added, never changed. Yesterday's reading is what it was. So the clerk files notes in order and never rewrites them. Two things follow: the store can compress hard, because neighbouring readings on the same line are close, and it can keep recent data ready while pushing old data into rougher totals, so years of history stay answerable without being as fine as today.

The third idea is the danger. If a tag takes a different value for every user, one line becomes millions of lines and the clerk drowns in the index. So the design refuses unbounded tags at the door, and each account has a limit. The one idea: collect tiny readings fast, group them by name and tags, answer over windows, and never let one tag explode the number of lines.
:::

The store is a time-series database, a shape built for this exact load. It is append-only, because samples are never updated, and it compresses well because consecutive values of a series sit close together, so delta and run-length encoding shrink the stream by an order of magnitude. Each series is a chunk of compressed samples, and an index maps series identity to its chunks. The failure that bites is cardinality: a label whose values are unbounded, like a user id or a raw URL, explodes the series count and the index, ingest falls behind, and the dashboard goes stale. Cardinality is bounded at ingest, and each tenant has a series cap.

## Check yourself

:::check[Why is cardinality the failure that takes down a metrics store?]
A label whose values are unbounded, like a user id or a raw URL, creates one series per value and explodes the index, so ingest falls behind and the dashboard goes stale. Cardinality is bounded at ingest and each tenant has a series cap.
:::
