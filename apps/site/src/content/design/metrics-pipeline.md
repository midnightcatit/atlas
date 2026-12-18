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

The store is a time-series database, a shape built for this exact load. It is append-only, because samples are never updated, and it compresses well because consecutive values of a series sit close together, so delta and run-length encoding shrink the stream by an order of magnitude. Each series is a chunk of compressed samples, and an index maps series identity to its chunks. The failure that bites is cardinality: a label whose values are unbounded, like a user id or a raw URL, explodes the series count and the index, ingest falls behind, and the dashboard goes stale. Cardinality is bounded at ingest, and each tenant has a series cap.

## Check yourself

:::check[Why is cardinality the failure that takes down a metrics store?]
A label whose values are unbounded, like a user id or a raw URL, creates one series per value and explodes the index, so ingest falls behind and the dashboard goes stale. Cardinality is bounded at ingest and each tenant has a series cap.
:::
