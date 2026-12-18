---
tier: working
domain: performance
related: [metric, percentiles, latency, aggregation]
last_reviewed: 2026-12-18
---

A count of how many samples fall in each value range, so a distribution can be seen instead of averaged away.

## In plain terms

:::plain[In plain terms]
A histogram counts how many samples fall in each range of values. The range is cut into buckets, and each sample adds one to its bucket. Instead of collapsing everything to a single average, it keeps the shape: how many were fast, how many slow, and how long the slow tail was. That shape is what a single number hides.
:::

## A concrete example

Latency from 0 to 100 milliseconds, cut into one-millisecond buckets, might show most requests in the 1 to 5 millisecond buckets and a thin tail out past 90. The average might read 6 milliseconds, which says nothing about the tail the users on slower requests actually feel. From the buckets you can read the 99th [[percentile]], the value under which 99 percent of requests fall, which is the number that matters for a service level.

## Where you meet it

You meet histograms in latency dashboards, in Prometheus and its `_bucket` series, and in profiling and benchmarking tools that record a distribution rather than a mean. A service level objective is usually expressed over a histogram percentile, because an average hides the slow requests users notice. The same idea is behind any chart that shows a spread of outcomes, and it is the natural companion to the [[metric]] counter and the [[aggregation]] that buckets arrive through.

## Related terms

- [[metric]]
- [[percentiles]]
- [[latency]]
- [[aggregation]]

## Used in

- [22 Measuring time](/low-latency/measuring-time)
- [26 The trading path](/low-latency/trading-path)
