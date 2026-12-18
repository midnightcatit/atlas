---
title: How an observability stack works
last_reviewed: 2026-12-16
references:
  - OpenTelemetry documentation, opentelemetry.io/docs
  - Prometheus documentation, prometheus.io/docs
  - Google SRE Book, sre.google
---

An [[observability stack]] collects three signals: metrics, numbers over time; logs, the events with detail; and traces, one request path across services. Together they answer what is happening, why, and where, which no single service can tell you alone.

:::plain[In plain terms]
An observability stack is how you watch a system. It keeps running numbers, the log lines, and the path one request took across many services, so when something breaks you can find out what and where.
:::

## Requirements

### Above the line

- Collect metrics, logs, and traces.
- Query and chart any of them.
- Alert when a metric crosses a line.

### Below the line

- Correlate one request across services.
- Bound the cost of volume and [[cardinality]].
- Keep alerts trustworthy.

## Core entities

- **Metric:** a number over time, a counter or a histogram.
- **Log:** a timestamped event with detail.
- **Span:** one unit of work inside a trace.
- **Trace:** the tree of spans for one request.
- **Alert rule:** a threshold over a metric, held for a duration.

## API

A service emits signals through a shared protocol; the stack stores and queries them.

```text
emit metric  http_requests_total{route="/v1/orders"} +1
emit span    trace_id=abc op=db.query 12ms
query        rate(http_requests_total[5m])
```

## High-level design

1. A service emits a metric, a log line, and spans.
2. A collector batches and forwards each signal.
3. Metrics go to a time-series store.
4. Logs and spans go to their own stores.
5. Alert rules evaluate over the metrics and page on-call.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Three signals with three stores is the design, because each answers a different question: a metric says what changed, a trace says where the time went, a log says what the code did. A [[trace context]] id forwarded by every service is what ties them together, so one request can be rebuilt across the fleet. The parts that bite are cost and trust: metrics and logs bill by volume, so sample traces and roll up old data, and a high-cardinality label is the usual bill explosion. An alert that fires on noise is worse than none, so alert on the symptom the user feels.

## Check yourself

:::check[Why does a trace context id tie the three signals together?]
A metric says what changed, a trace says where the time went, and a log says what the code did. Forwarding one context id lets a single request be rebuilt across the fleet, so the three stores answer one question together.
:::
