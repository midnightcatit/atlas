---
tier: working
domain: cloud
kind: metric
related: [rpo, failover, disaster recovery, restore]
last_reviewed: 2026-12-18
---

Recovery time objective: how long the service may be down, from the failure to serving traffic again.

## In plain terms

:::plain[In plain terms]
[[RTO]], the recovery time objective, answers "how long can we be down?". It measures the time from a failure to the service serving traffic again. A short RTO demands a ready standby, automatic failover and rehearsals; a long RTO can be met by restoring from a backup by hand. Like [[RPO]] it is a business choice that dictates the design.
:::

## A concrete example

A service with an RTO of 15 minutes must detect the failure and switch to a standby fast enough to meet it. That usually means a warm standby in another zone, health checks that fail over in about a minute, and DNS or a [[load balancer]] that reroutes. A service with an RTO of 24 hours can restore from last night's backup the next morning, far cheaper, at the cost of a full day of downtime.

## Where you meet it

You meet RTO in [[disaster recovery]] plans, in the failover settings of managed databases and load balancers, and in [[chaos engineering|chaos engineering]] exercises that measure whether the real recovery time matches the promise. It is often paired with RPO, and both appear in service contracts as commitments.

## Related terms

- [[rpo]]
- [[failover]]
- [[disaster recovery]]
- [[restore]]

## Used in

- [Failover and disaster recovery](/design/failover)
- [Reliability and disaster recovery](/cloud/reliability-and-dr)
