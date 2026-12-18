---
tier: working
domain: observability
kind: metric
related: [error budget, slo, alert, sla]
last_reviewed: 2026-12-18
---

How fast the [[error budget]] is being spent, one meaning a steady pace and ten meaning ten times the allowed rate.

## In plain terms

:::plain[In plain terms]
A service is allowed a certain amount of failure over a window, say one day. The pace at which that allowance is being used matters more than the running total, because the pace tells you whether it will run out. A pace of one spends it evenly across the window; a pace of ten would exhaust it ten times too soon. Watching the pace, not the total, is what gives an early warning.
:::

## A concrete example

A 30-day objective of 99.9 percent availability on a million requests a day allows about 30,000 failed requests over the month. At a [[burn rate]] of 1 that budget lasts the full window. At a rate of 14 it is gone in about two days, so an alert fires when the one-hour burn rate passes 14, catching a fast outage before the budget is spent. A slower alert at a rate of 6 over six hours catches a steady leak.

## Where you meet it

You meet burn rate in site reliability practice, in the alerting rules that watch a service level objective, and in the pages of the Google SRE book that named it. A monitoring system computes it from the same counters it charts, comparing the observed failure rate to the one the [[error budget|budget]] allows. It turns a fuzzy question, "are we healthy this month", into a number that fires an alert at the right moment.

## Related terms

- [[error budget]]
- [[slo]]
- [[alert]]
- [[sla]]

## Used in

- [47 Operating a service](/software/operating-a-service)
- [55 Observability and operations](/cloud/observability-and-ops)
