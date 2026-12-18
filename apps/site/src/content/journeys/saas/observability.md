---
title: Observability
last_reviewed: 2026-12-02
references:
  - Google, Site Reliability Engineering, on monitoring and the four golden signals
  - OpenTelemetry specification
  - Brendan Gregg, Systems Performance, on the USE method
---

Observability is how you find out what broke, and why, without guessing. It is three kinds of data that answer three different questions: metrics tell you that something is wrong, traces tell you where in the request the time went, and logs tell you the detail of one event. A system that runs for other people without all three is a system you cannot operate.

:::plain[In plain terms]
You cannot fix what you cannot see. Observability is the instrumentation that shows you, from the outside, what the system is doing inside: a chart that says the error rate just jumped, a trace that shows the request spent its time in one database call, and a log line that shows the exact input that broke it.
:::

## The three signals

- **Metrics.** Numbers over time: request rate, error rate, latency, saturation. Cheap to store, cheap to alert on, and they answer "is it healthy."
- **Traces.** The path of one request through every service, with a span per hop and a duration each. They answer "where did the time go."
- **Logs.** Discrete events, structured as key-value pairs. They answer "what exactly happened," which is the last question you ask.

The four **[[golden signals]]**, from Google's SRE book, are the metric set to start with: latency, traffic, errors, and saturation.

## The API

```
metrics   a time series per name and label set, scraped or pushed
traces    a span { trace_id, span_id, parent, service, start, duration, status }
logs      a line { timestamp, level, service, message, fields }
```

The one field that ties them together is the **trace id**, propagated in a header on every request. It is what lets you go from a slow trace to the exact logs of that request.

## Data model and scale

Metrics are the cheapest and the most voluminous: a metric with high-[[cardinality]] labels can explode. The discipline is to bound [[cardinality]], keep labels to dimensions you actually query, and aggregate the rest away.

Traces are sampled, because storing every span of every request is too much. Head sampling decides at the start; tail sampling decides after, keeping the slow and failed requests and dropping the boring ones.

Logs are the most expensive per byte, so they are structured, leveled, and given a retention policy. A hot path that logs every message, from module 15, has already lost.

## Failure modes

- **Cardinality blowup.** A label with unbounded values (a user id, a raw URL) turns a metric into millions of series and takes the store down. Bound the labels.
- **An alert nobody reads.** Too many alerts train people to ignore them. Alert on symptoms the user feels, not on every cause.
- **Missing context.** A log line with no trace id and no request id is nearly useless in an incident.

## Where the time goes

Instrumentation is not free: a metric update is nanoseconds, a span is a small allocation, a log line is a write. On a hot path these add up, which is why latency code samples and batches its telemetry. The goal is enough visibility to operate the system, and little enough overhead that the measurement does not change what it measures. Module 47 is where this becomes the job.
