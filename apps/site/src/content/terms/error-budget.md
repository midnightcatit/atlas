---
tier: working
domain: observability
kind: metric
related: [slo, sli, burn rate, availability]
last_reviewed: 2026-12-18
---

The failure an [[SLO]] allows, such as the fraction of a period a service may be down. Spending it is a decision, and exhausting it means stop and fix.

## In plain terms

:::plain[In plain terms]
An [[error budget]] is the amount of failure a service is allowed over a window. If the target is 99.9 percent availability, the budget is the other 0.1 percent, the slice of time the service may be down. It turns reliability into a spending decision: while there is budget left, the team can take risks and ship; once it is spent, the priority flips to stopping new work and fixing what is broken.
:::

## A concrete example

A target of 99.9 percent over a 30-day month allows about 43 minutes of downtime. A single ten-minute outage spends roughly a quarter of the monthly budget; three of them exhaust it. That is the point of writing the number down: a team can point at the budget and argue with data about whether to keep pushing a risky change or pause and harden the system, instead of trading opinions about how reliable is reliable enough.

## Where you meet it

You meet error budgets in site reliability practice, next to the service level objective that defines them and the service level indicator that measures them. A monitoring system tracks how fast the budget is being used, the [[burn rate]], and alerts when it is going too quickly. The budget is a management tool as much as a technical one: it gives a release decision a number behind it, so "ship" and "stop and fix" are not just a matter of who is in the room.

## Related terms

- [[slo]]
- [[sli]]
- [[burn rate]]
- [[availability]]

## Used in

- [47 Operating a service](/software/operating-a-service)
- [55 Observability and operations](/cloud/observability-and-ops)
