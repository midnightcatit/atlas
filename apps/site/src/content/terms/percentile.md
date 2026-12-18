---
tier: working
domain: performance
kind: metric
related: [percentiles, tail latency, histogram, latency]
last_reviewed: 2026-12-18
---

A value in a distribution that a given share of events fall below or above, such as the p99, which 99 percent of events beat. It exposes the tail an average hides.

## In plain terms

:::plain[In plain terms]
A percentile marks a position inside a spread of numbers, not the middle. The 50th percentile is the median. The 99th percentile is the value that 99 percent of the measurements fall at or below, so only about one in a hundred goes higher or slower. An average smooths away the slow cases; a percentile puts them back in view, which is what matters when a few slow requests make users unhappy.
:::

## A concrete example

Of 1,000 requests, 990 finish in under 60 milliseconds and 10 take 400 milliseconds. The average is about 54 milliseconds, which looks fine. The p99 sits at 400 milliseconds, which says one request in a hundred waits that long. A dashboard showing only the average would say the service is healthy while a small group of users is stuck waiting.

## Where you meet it

[[Percentiles]] are the normal way to report latency: p50, p95, p99, p99.9. You meet them in monitoring tools such as Prometheus, Datadog and Grafana, in load-testing tools like wrk and k6, and in service level objectives written as "99.9 percent of requests under 300 milliseconds". Cloud providers and payment APIs publish percentiles rather than averages.

## Related terms

- [[percentiles]]
- [[tail latency]]
- [[histogram]]
- [[latency]]

## Used in

- [Counters and instrumentation](/runtime/instrumentation-and-counters)
