---
tier: working
domain: observability
kind: concept
related: [observability, metric, log, distributed tracing]
last_reviewed: 2026-12-18
---

The data a system emits about itself: metrics, logs, and traces.

## In plain terms

:::plain[In plain terms]
Telemetry is the data a running system produces about its own behaviour, sent somewhere it can be watched. It comes in three main kinds: metrics, numbers over time such as requests per second; logs, records of events; and traces, which follow one request through many services. A system is observable when its telemetry lets you answer questions about it without adding new code.
:::

## A concrete example

A service emits a counter of requests, a histogram of their latency, a log line per error with a request ID, and a span per request. When users report slowness, the team looks at the latency histogram, sees the p99 jump at 14:00, filters logs by level and time, and opens a trace to find the slow downstream call. No new deployment was needed to investigate.

## Where you meet it

You meet telemetry in every monitoring stack: Prometheus and Grafana for metrics, the ELK or Loki stack for logs, and Jaeger or Tempo for traces, all fed by the OpenTelemetry standard. Cloud providers offer managed versions. The volume and cost of telemetry are themselves a design problem, which is why sampling exists.

## Related terms

- [[observability]]
- [[metric]]
- [[log]]
- [[distributed tracing]]

## Used in

- [Operating a service](/software/operating-a-service)
