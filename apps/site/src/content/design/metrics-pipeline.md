---
title: Design a metrics pipeline
last_reviewed: 2026-12-01
references:
  - Prometheus Documentation, "Data model" and "Storage", 2024
  - Ted Dunning and Otmar Ertl, "Computing Extremely Accurate Quantiles Using t-Digests", arXiv:1902.04023, 2019
  - Jay Kreps, "The Log: What every software engineer should know about real-time data's unifying abstraction", LinkedIn Engineering, 2013
  - Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy, Site Reliability Engineering, O'Reilly, 2016
  - Brendan Gregg, Systems Performance, second edition, 2020
---

A metrics pipeline takes a firehose of numbers and turns it into answers. The numbers come in fast, millions of events a second, and each one is tiny: a name, a few labels, a value, a time. The answers are questions like what is the ninety-ninth percentile latency of this endpoint over the last five minutes, and how many requests failed in the last hour. The design problem is that the incoming stream is huge, the questions are over windows and percentiles, and the two pull in opposite directions.

:::plain[In plain terms]
Every service reports numbers about itself: requests served, errors, latency. A metrics pipeline collects those numbers from thousands of machines, stores them compactly, and lets you ask questions over time. The catch is that raw numbers are far too many to keep forever, and a percentile cannot be computed from an average. So the pipeline keeps recent data at full detail, rolls older data into coarser summaries, and uses a sketch that can estimate percentiles without keeping every value.
:::

## Requirements

Functional:

- Services push or expose counters, gauges, and histograms.
- The pipeline ingests the stream and stores it durably.
- Queries answer rates, sums, and percentiles over a time range, grouped by labels.
- Dashboards read the recent window continuously, and alerts evaluate rules on the stream.
- Old data is retained at lower resolution, and recent data at high resolution.

Non-functional:

- Ingestion scales with the number of events, not the number of queries, and a slow query never blocks ingestion.
- Writes are cheap and append-only, because the write rate is enormous.
- Queries return in well under a second for a dashboard, over a window of minutes to hours.
- The store is compact, so a day of data fits in a reasonable amount of disk.
- The system tolerates data arriving late or out of order, within a bound.

Scale, as a worked example (all illustrative): 10 million events per second at peak, 100 thousand distinct time series, a raw sample kept for 15 days and a one-minute rollup kept for a year. Ten million samples a second at, say, 16 bytes each is about 160 MB per second of raw data, which is roughly 14 TB a day, and that is the number that forces compression and rollups.

## The API

Two surfaces: one to write, one to read.

The write is a batch of samples, either pushed by an agent or scraped from a service that exposes them.

```http
POST /api/v1/write
Content-Type: application/x-protobuf

series: http_requests_total{job="api",route="/orders",status="200"}
samples: (t=1733212800, v=1042), (t=1733212860, v=1099)
```

The read is a query with a time range and an aggregation.

```http
GET /api/v1/query_range
    ?query=histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))
    &start=1733212000&end=1733213000&step=15
```

```json
{
  "result": [
    { "metric": { "route": "/orders" }, "values": [[1733212800, "0.184"], [1733212860, "0.191"]] }
  ]
}
```

The query names the aggregation and the window, and the server decides how to compute it. This is the same declarative idea as SQL: you say what you want, and the engine picks the plan.

## The data model

A metric is a name plus a set of labels, and the pair is the identity of a time series.

```
http_requests_total{job="api", route="/orders", status="200"}  ->  a series
```

The name is what the number is, and the labels are the dimensions it is broken down by. One metric with three label keys, each with a few values, multiplies into many series. That product is the [[cardinality]] of the metric, and it is the single most important number in the design, because each distinct series is its own storage and its own index entry. A label whose value is a user id or a request id makes one series per value, so a million users is a million series from one metric. High-cardinality detail belongs in logs, not in metrics.

The stored sample is a pair of a timestamp and a value.

```
sample: (series_id, timestamp_ms, value)   value is a float64
```

The store is a [[time-series database]], a store built for exactly this shape. It is append-only, because samples are never updated, and it compresses well because consecutive values of a series are close together, so a delta encoding and a run-length encoding shrink the stream by an order of magnitude. Each series is a chunk of compressed samples, and the index maps a series identity to its chunks. The shape is a write-heavy, time-ordered log, and a general relational store with an index per row is the wrong tool because the row count is astronomical.

For percentiles, the store keeps a [[histogram]] or a sketch rather than every value. A service records its latency into buckets, and the percentile is estimated from the bucket counts. The t-digest, described by Dunning and Ertl, is a sketch that keeps a small summary of the distribution and answers quantile queries with high accuracy, which is why it is the common choice when you cannot keep every value.

## The high-level design

The stream flows one way, from the services to the store, and the queries read from the store.

:::figure[golden-signals]

The write path:

1. An agent on each host, or the service itself, collects samples.
2. It batches them and sends them to an ingestion gateway.
3. The gateway validates and authenticates, then appends the batch to a durable [[message queue]] such as Kafka. The queue is the buffer that decouples the burst from the store.
4. Stream processors consume the queue, apply any rollups, and write the samples into the time-series store, partitioned by series.
5. A second stream applies the alert rules, evaluating each rule against the live samples and firing when a condition holds.

The read path:

1. A dashboard or an alert asks a query with a range and an aggregation.
2. The query service parses the query, finds the series that match the label filters, and reads their chunks from the store.
3. It applies the aggregation over the range, and returns the result.

The queue between the gateway and the store is the key piece. It means the ingestion gateway can accept a burst and never drop it, and the store can process at its own pace. It also means the store can be restarted without losing the stream, because the queue holds the recent samples until the store confirms them.

:::figure[latency-histogram]

## Scaling and the hard part

The hard part is cardinality, and the second hard part is percentiles over a stream you cannot keep.

**Cardinality** is the product of the label value counts, and it grows faster than anyone expects. A metric with a `route` label and a `status` label looks small until the route includes an id, and then it is one series per order. The cost is not just storage: the index has to hold every series, and a query that matches many series has to touch them all. The controls are to limit which labels are allowed, to drop or hash high-cardinality values at the gateway, and to move the detailed breakdown to logs, where a search can find one request among millions. The gateway is the right place to enforce this, because rejecting a bad label at ingestion is cheaper than storing a million series.

**Percentiles** cannot be computed from a sum or an average, so you cannot store a running mean and derive the ninety-ninth percentile. The options are to keep every value, which is what the write rate forbids, or to keep a sketch. The histogram buckets and the t-digest are both sketches: they keep a bounded summary per series and answer the percentile with a small, known error. The trade is exactness for size, and the error is small enough that a percentile from a sketch is what a dashboard should show. For an alert that must be exact, keep the raw values for the alert window and compute the percentile exactly over that window.

**Rollups and downsampling.** Raw samples are kept for a short window, and older data is rolled into coarser summaries. A one-minute rollup stores the count, the sum, and the sketch for each minute, so a query over a month reads minute summaries rather than every sample. The rollup is a background job over the store, and it is what makes long retention affordable. A [[watermark]] tracks how late a sample may arrive: a sample older than the watermark is either rejected or written into the correct past bucket, and the choice is a trade between simplicity and accuracy.

**Partitioning.** The store is partitioned by series and by time. Time partitioning lets old chunks be dropped and rolled up without touching the recent ones, and series partitioning spreads the write load. A query that spans many series fans out across partitions and gathers the results, which is a [[scatter-gather]] over the store.

## Failure modes

- **A cardinality explosion.** One deploy adds a label with a high-cardinality value, and the series count jumps. The gateway rate-limits new series and the metric that tracks series count is watched, because the explosion is a slow outage that fills the store.
- **A queue backlog.** The store falls behind and the queue grows. The gateway can shed load or the store can be scaled out, and because the queue is durable, a backlog is a delay rather than a loss, up to the retention of the queue.
- **Late data.** A machine was offline and sends an hour of samples late. The store either accepts them into the past, which changes an already-answered query, or rejects them past the watermark. The watermark bound is the contract.
- **A query that touches everything.** A dashboard asks for a wide label match over a long range and reads millions of series. The query service caps the number of series and the range, and returns a partial answer with a note rather than timing out the whole system.
- **A gap in a series.** A machine is down and its samples are missing, so a rate over the gap is wrong. The query shows the gap rather than interpolating over it, because a made-up value is worse than a visible hole.
- **The alert path stalls.** If alerts are evaluated by the same store that serves dashboards, a slow query can delay an alert. The alert path is kept separate and runs off the live stream, so it is not affected by dashboard load.

## Trade-offs

The first trade is resolution against retention. Keeping every raw sample forever is exact and unaffordable, so the pipeline keeps raw data briefly and rollups for longer. The alternative, keeping only rollups, loses the ability to look closely at a short incident, which is exactly when you need the detail. The window for raw data is chosen to cover the incident window you care about.

The second trade is exact percentiles against size. A sketch answers a percentile from a bounded summary, so it is small and approximate. Keeping every value is exact and grows with the request rate. The pipeline picks the sketch for the general case and keeps exact values only where an alert demands them.

The third trade is push against pull. A push model, where services send samples, handles short-lived jobs that exit before a scrape, and it needs the service to know where to send. A pull model, where the pipeline scrapes services, makes it easy to tell whether a target is up and to centralize the configuration, and it misses a job that exits between scrapes. Real systems use both, with a push gateway for the jobs that cannot be scraped.

## Where this leads

The metrics pipeline is module 38, Distributed systems, for the queue that buffers the burst, the partitioning, and the late-data watermark; and module 41, Operating a service, for the golden signals, the percentiles, and the alerts that read this data and page a person when a service degrades.
