---
tier: working
domain: observability
kind: concept
related: [metric, histogram, aggregation, log]
last_reviewed: 2026-12-18
---

The number of distinct time series a metric produces, which is the product of the value counts of its labels.

## In plain terms

:::plain[In plain terms]
[[Cardinality]] is how many separate time series a metric creates. If a metric carries labels, each combination of label values becomes its own series, and the counts multiply. Two labels with five and six values make thirty series from one metric. Add a label whose values are many, such as a user id, and the number explodes, which is why cardinality is watched so closely in a metrics system.
:::

## A concrete example

A request counter labelled by method with 5 values, status with 6, and path with 200 makes 6,000 series per instance. Run it on 50 instances and that is 300,000 series for one metric. That is large but manageable. Now add a user id with a million values and the same metric would want billions of series, which no store can hold, so the label is dropped or the values are bucketed first.

## Where you meet it

You meet cardinality in Prometheus, Datadog, CloudWatch and every metrics store, usually as a chart of series count and a warning when it climbs. It is the reason a good [[metric]] uses a small set of labels and puts high-value detail in a [[log]] instead, where it can be searched without creating a series per value. Aggregation reduces cardinality by summing over a label; keeping it high is a hidden cost that shows up as memory and money.

## Related terms

- [[metric]]
- [[histogram]]
- [[aggregation]]
- [[log]]

## Used in

- [B2B SaaS: a click in a web app: Observability](/journeys/saas/observability)
- [55 Observability and operations](/cloud/observability-and-ops)
