---
tier: working
domain: cloud
kind: metric
related: [rto, backup, restore, disaster recovery]
last_reviewed: 2026-12-18
---

Recovery point objective: how much data you may lose, measured as the age of the newest copy you can restore to.

## In plain terms

:::plain[In plain terms]
[[RPO]], the recovery point objective, answers "how much data can we afford to lose?". It is measured as time: if the newest restorable copy is one hour old, the RPO is one hour, because an outage now could lose up to an hour of writes. It is a decision about the business, not a property of the technology, and it sets how often data must be copied somewhere safe.
:::

## A concrete example

A payments database with an RPO of 5 minutes must ship changes to a replica at least every 5 minutes, or use synchronous replication so nothing is lost at all. A photo service happy to lose a day might back up nightly. If an outage happens 4 minutes after the last copy and the RPO is 5 minutes, the loss is within budget; at 20 minutes it is not, and the design has failed its own target.

## Where you meet it

You meet RPO in every [[disaster recovery]] plan, in cloud backup services such as AWS Backup and Azure Site Recovery, and in database replication settings where you choose synchronous or asynchronous. It sits beside [[RTO]] in the pair of numbers a plan is written around.

## Related terms

- [[rto]]
- [[backup]]
- [[restore]]
- [[disaster recovery]]

## Used in

- [Failover and disaster recovery](/design/failover)
- [Reliability and disaster recovery](/cloud/reliability-and-dr)
