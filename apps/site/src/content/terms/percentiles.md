---
tier: working
domain: performance
kind: metric
related: [percentile, tail latency, histogram, latency]
last_reviewed: 2026-12-18
---

Ways to describe a distribution above the average, such as the 99th percentile, which is the value 99 percent of events beat.

## In plain terms

:::plain[In plain terms]
[[Percentiles]] are the family of cut points that describe a spread of numbers. The 50th is the middle, the 90th is the value nine in ten fall below, and the 99th is the value 99 in 100 fall below. Reporting several at once, such as p50, p95 and p99, sketches the shape of a distribution without drawing it: where the typical case sits and how far the slow cases stretch.
:::

## A concrete example

A load test reports p50 of 12 ms, p95 of 45 ms, p99 of 310 ms and p99.9 of 1,200 ms. The p50 says half of requests finish in 12 ms, so most users are happy. The gap up to p99 says a small group waits 300 ms or more, and the p99.9 says roughly one request in a thousand takes over a second. Averaging the same numbers into one figure, about 20 ms, would hide the whole story.

## Where you meet it

You meet them in every performance dashboard and most cloud status pages: Prometheus histograms, Datadog APM, New Relic, and the percentile tables of load balancers. [[SLO]] docs, such as Google's SRE book, write targets in percentiles, and histogram_quantile in PromQL is the query people reach for.

## Related terms

- [[percentile]]
- [[tail latency]]
- [[histogram]]
- [[latency]]

## Used in

- [Measuring time](/low-latency/measuring-time)
- [The trading path](/low-latency/trading-path)
- [Observability and operations](/cloud/observability-and-ops)
- [Build an inference service](/build/inference-service)
