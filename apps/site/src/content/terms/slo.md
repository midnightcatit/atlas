---
tier: working
domain: observability
kind: concept
related: [sli, sla, error budget, golden signals]
last_reviewed: 2026-12-18
---

A service level objective: a target or range for an indicator, such as 99.9 percent of requests under 300 milliseconds.

## In plain terms

:::plain[In plain terms]
A service level objective is an internal target for how well a service should perform, written against a measurable indicator. An example is "99.9 percent of requests succeed in under 300 milliseconds over a rolling 30 days". The [[SLO]] is the goal the team holds itself to; the indicator is the measurement, and the [[sla|SLA]] is the promise to customers, usually looser than the SLO so there is room.
:::

## A concrete example

A team sets an SLO of 99.9 percent availability over 30 days. That allows about 43 minutes of downtime a month, the [[error budget]]. If the service is down for 30 minutes in the first week, most of the budget is spent and the team slows feature work until reliability improves. The number turns a vague wish into a decision.

## Where you meet it

You meet SLOs in Google's SRE practice and its book, in monitoring tools such as Nobl9, Datadog and Grafana that track error budgets, and in the dashboards of most mature engineering teams. They are written against measurable indicators like request success rate and latency, and they sit above SLAs in contracts.

## Related terms

- [[sli]]
- [[sla]]
- [[error budget]]
- [[golden signals]]

## Used in

- [Operating a service](/software/operating-a-service)
- [Observability and operations](/cloud/observability-and-ops)
- [Shedding and tuning](/runtime/shedding-and-tuning)
