---
title: How a time-series database works
last_reviewed: 2026-12-16
references:
  - Prometheus documentation, prometheus.io/docs
  - InfluxDB documentation, docs.influxdata.com
  - Google SRE Book, sre.google
---

A [[time-series database]] stores numbers with a timestamp, one sample after another, and answers a question like the average CPU over the last hour. Metrics arrive as a steady append-only stream, which is a different shape from the rows a table store is built for.

:::hurry[In a hurry]
A time-series database stores numbers with a timestamp, one sample after another, and answers a question like the average CPU over the last hour in a fraction of a second. Metrics arrive as a steady append-only stream, a very different shape from the rows a table store is built for. The compressed chunk is the design: samples for one series are stored together and delta-encoded, so a year of a series is tiny, which is what makes a high append rate affordable. The parts that bite are [[cardinality]] and retention. A label with unbounded values, a request id or a user id, creates one series per value and explodes the index, which is the classic way to take down a metrics store. So raw points are kept for days and rollups for months, and the rest is dropped. Watch a hot series and a query with no time bound, because both keep growing.
:::

:::plain[In plain terms]
A time-series database keeps readings over time and answers how a number moved over a window. It is made for the flood of little samples that monitoring produces, not for transactions.
:::

## Requirements

### Above the line

- Store a sample with a timestamp and labels.
- Answer a range query over a window.
- Ingest a high append rate.

### Below the line

- Compress time-ordered samples hard.
- Roll up old data to save space.
- Bound [[cardinality]] so the index survives.

## Core entities

- **Series:** one metric with a fixed label set.
- **Sample:** a value at a timestamp.
- **Chunk:** a compressed block of samples for one series.
- **Label:** a key-value that names a series.
- **Rollup:** a precomputed aggregate over a range.

## API

The interface is a write of samples and a query over a window with an aggregation.

```text
write cpu{host="a"} 21.4 @1733212860
query avg_over_time(cpu{host="a"}[5m])
   over last 1h
```

## High-level design

1. Agents push or a scraper pulls samples.
2. The ingest node appends them to the series.
3. Samples are compressed into a chunk per time window.
4. The series index records which labels map to which chunks.
5. A query scans the chunks and, for old data, a rollup.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a weather station that takes a reading every minute and someone later asking how the temperature moved over the last hour. The station does not care about a tidy table; it just keeps laying down readings in time order, one after another. A time-series database is built for exactly that flood of little timestamped numbers, and its whole job is to store them cheaply and answer how they moved over a window.

The first idea is grouping samples by series. All the readings from one source with the same labels belong together, in the order they happened, so the database stores them as one stream rather than scattered rows. That is what lets a question about one source touch only that source's readings.

The second idea is squeezing the numbers. In time order, each reading is usually close to the one before, so you can store the small difference instead of the full value each time. A year of readings then takes almost no space, which is why the database can swallow millions of new readings a second.

The third idea is the danger. If a label takes a different value for every request or every user, one series becomes millions of series and the index buckles. That is the classic way a metrics store goes down, so labels like that are kept out.

The last idea is what to keep. Recent readings are kept in full, older ones are folded into rougher summaries, and the very old are dropped, so history stays affordable without storing every point forever. Watch also for one very busy source and for a question with no time limit, because both keep growing. The one idea: keep each source's readings together and in order, squeeze them hard, refuse labels that explode the count, and age old data out.
:::

The compressed chunk is the design: samples for one series are stored together and delta-encoded, so a year of a series is tiny, which is what makes a high append rate affordable. The parts that bite are cardinality and retention. A label with unbounded values, a request id or a user id, creates one series per value and explodes the index, which is the classic way to take down a metrics store. Keep raw points for days and rollups for months, and drop the rest. Watch a hot series and a query with no time bound.

## Check yourself

:::check[Why is the compressed chunk the design?]
Samples for one series are stored together and delta-encoded, so a year of a series is tiny, which is what makes a high append rate affordable. Cardinality and retention are what bite if left unbounded, so raw points are kept for days and rollups for months.
:::
