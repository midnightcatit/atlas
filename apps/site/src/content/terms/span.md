---
tier: working
domain: observability
related: [distributed tracing, trace context, instrumentation, metric]
last_reviewed: 2026-12-18
---

One timed unit of work inside a trace, with a start, a duration, and a parent. A trace is the tree of spans for one request.

## In plain terms

:::plain[In plain terms]
A span is one unit of work recorded during a request: the time it started, how long it took, and what it belongs to. Spans form a tree by their parent, so a web request is the root span and each database query, cache call or downstream service call is a child beneath it. Together the tree is a trace, and drawing it shows where the time in a request went.
:::

## A concrete example

A checkout request that takes 250 milliseconds produces a trace: the root span is the [[HTTP]] handler at 250 ms, with a child database span at 180 ms and a child payment-service span at 60 ms. Reading the tree shows the database call dominates, so that is where to look. Each span carries tags such as the [[SQL]] statement and the service name. The trace is assembled from spans that share an ID.

## Where you meet it

You meet spans in [[distributed tracing|distributed tracing]] tools: OpenTelemetry produces them, and Jaeger, Tempo and Datadog display them. A trace ID travels in the request headers so each service adds its spans to the same tree. A service without instrumentation shows up as a gap in the trace, which is why teams add spans to their critical paths.

## Related terms

- [[distributed tracing]]
- [[trace context]]
- [[instrumentation]]
- [[metric]]

## Used in

- [Observability and operations](/cloud/observability-and-ops)
