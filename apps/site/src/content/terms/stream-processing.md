---
tier: working
domain: distributed systems
kind: concept
related: [stream processor, watermark, batch engine, event bus]
last_reviewed: 2026-12-18
---

Computing over a stream as it arrives, such as a windowed count or a join, instead of reading a stored batch after the fact.

## In plain terms

:::plain[In plain terms]
[[Stream processing]] computes over data as it arrives, one event at a time, rather than reading a stored pile of it later. The work is described as operations on the stream: count events per minute, join each event to a lookup table, or alert when a value crosses a line. Because the result is produced continuously, it can drive live dashboards, fraud checks or alerts within milliseconds of the event.
:::

## A concrete example

A clickstream of 100,000 events a second is counted per ad in one-minute windows. A stream job keeps a rolling count per ad, emits the total when each window closes, and drops the oldest window. A batch job doing the same thing would rerun every few minutes over stored data, fine for a nightly report but too slow to spot a failing ad in the last minute. The two often run together, the stream for live numbers and the batch for the corrected record.

## Where you meet it

You meet stream processing in Apache Flink, Spark Structured Streaming, Kafka Streams, and cloud services such as Google Dataflow and AWS Kinesis. It powers live metrics, real-time fraud detection and event-driven features. It usually reads from a log such as Kafka, writes to another store, and deals with late and out-of-order events using watermarks.

## Related terms

- [[stream processor]]
- [[watermark]]
- [[batch engine]]
- [[event bus]]

## Used in

- [Design a metrics monitoring system](/design/metrics-pipeline)
- [Design a news aggregator](/design/news-aggregator)
- [Design an activity feed](/design/activity-feed)
- [Design an ad click aggregator](/design/ad-click-aggregator)
