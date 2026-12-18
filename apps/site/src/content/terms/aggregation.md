---
tier: working
domain: observability
kind: mechanism
related: [metric, histogram, percentiles, cardinality]
last_reviewed: 2026-12-18
---

Combining many samples into a summary, such as a rate, a sum, or a percentile over a window, which is how a metric becomes a chart.

## In plain terms

:::plain[In plain terms]
A system cannot chart every request, so it groups them. Aggregation takes the raw samples over a window, say one minute, and reduces them to a few numbers: how many, how fast on average, or how slow the worst few were. A rate turns two counters a minute apart into "requests per second". Without this step there is only an endless stream of points, and nothing a person can read.
:::

## A concrete example

An [[HTTP]] server emits a counter that only ever rises. At 12:00 it reads 1,000,000 and at 12:01 it reads 1,060,000. The aggregation takes the difference, 60,000, divides by 60 seconds, and reports 1,000 requests per second. In the same window it builds a [[histogram]] of latencies and reads off the 99th [[percentile]], 240 ms. Both numbers come from the same 60,000 events, reduced to a chart a human can scan.

## Where you meet it

You meet aggregation in every metrics system: Prometheus, Graphite, Datadog, and CloudWatch all aggregate raw events into time series, then chart them. A dashboard panel asking for "p99 latency over 5 minutes" is running this step. Logs aggregate too, into counts by [[status code]], and billing aggregates usage into a monthly total. The trade-off is [[cardinality]]: aggregate on too many dimensions and the store grows without bound.

## Related terms

- [[metric]]
- [[histogram]]
- [[percentiles]]
- [[cardinality]]

## Used in

- [55 Observability and operations](/cloud/observability-and-ops)
- [47 Operating a service](/software/operating-a-service)
