---
tier: working
domain: observability
related: [incident, alert, postmortem, runbook]
last_reviewed: 2026-12-18
---

The person whose turn it is to carry the pager and respond first when a service breaks.

## In plain terms

:::plain[In plain terms]
On-call is a rotating duty. For a set period, one engineer is the first person the alerting system wakes when something goes wrong. They acknowledge the page, work out what is failing, and either fix it or bring in the right people. The rest of the team can sleep because someone is always holding the pager.
:::

## A concrete example

A team of six runs a one-week rotation. A checkout service starts returning errors at 03:10, the alert fires and pages whoever is on call. They acknowledge within five minutes, check the dashboard, see the error rate rose just after a deploy, roll the deploy back, and errors stop by 03:25. The next morning the team writes a [[postmortem]]. The on-call engineer's job was to stop the bleeding, not to find the root cause alone.

## Where you meet it

You meet it in the tools that carry the pages, such as PagerDuty, Opsgenie or VictorOps, and in the dashboards that fire the alerts, such as Grafana or Datadog. The schedule usually lives in those tools or a shared calendar, and an escalation policy behind it says who is paged if the first person does not answer.

## Related terms

- [[incident]]
- [[alert]]
- [[postmortem]]
- [[runbook]]

## Used in

- [Operating a service](/software/operating-a-service)
- [Observability and operations](/cloud/observability-and-ops)
