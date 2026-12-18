---
tier: working
domain: observability
kind: metric
related: [incident, slo, error budget, availability]
last_reviewed: 2026-12-18
---

Mean time to recovery: the average time a service is down per incident. Lowering it often cuts total outage more than preventing rare failures.

## In plain terms

:::plain[In plain terms]
The average time a service stays down for each incident, from the moment it fails to the moment it serves again. It is the part of reliability you control directly: failures will come, but how long they last is mostly a matter of how fast you notice and how fast you can fix. Cutting the recovery time often removes more total downtime than trying to prevent every rare failure.
:::

## A concrete example

A service has three incidents a year, each leaving it down about twenty minutes on average, so sixty minutes of outage in total. Halving the recovery time to ten minutes saves thirty minutes a year, the same as preventing one and a half incidents entirely, and it is usually far easier. The levers are fast detection, a one-command rollback, a written [[runbook]] for the common failures, and shipping changes behind a switch that can be turned off in seconds.

## Where you meet it

You meet [[mttr|MTTR]] in site reliability practice, alongside the mean time between failures and the service level objective for availability. The two together frame the reliability budget: fewer failures or faster recovery, and the second is often the cheaper path. A team chases it with better alerts, so a problem is caught in seconds, and with rehearsed rollbacks, so the fix is a button rather than a scramble, which is why the recovery side gets so much attention.

## Related terms

- [[incident]]
- [[slo]]
- [[error budget]]
- [[availability]]

## Used in

- [47 Operating a service](/software/operating-a-service)
- [55 Observability and operations](/cloud/observability-and-ops)
