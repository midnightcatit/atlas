---
tier: working
domain: cloud
kind: mechanism
related: [backup, disaster recovery, rto, rpo]
last_reviewed: 2026-12-18
---

Bringing data back from a backup, a separate skill from taking the backup and the only one that counts in an incident.

## In plain terms

:::plain[In plain terms]
Restore is the act of bringing data back from a backup. Taking a backup and restoring it are different jobs, and only restore matters when you need it. A backup that has never been restored is a hope, not a guarantee. A good restore plan says who can trigger it, how long it takes, and how you prove the data is complete afterwards.
:::

## A concrete example

A team backs up its database every night. When a bad migration deletes a table at noon, the restore means loading last night's backup into a new database and replaying the day's [[write-ahead log]] to get back to just before the deletion. For a 200 GB database that takes about 40 minutes. If the team had never rehearsed it, those 40 minutes could become hours of guesswork.

## Where you meet it

You meet restore in every backup product: AWS Backup, Velero for Kubernetes, pg_restore for PostgreSQL, and the point in time recovery of most managed databases. It is tested in [[disaster recovery]] drills and game days, and its target time is the [[RTO]] a team commits to.

## Related terms

- [[backup]]
- [[disaster recovery]]
- [[rto]]
- [[rpo]]

## Used in

- [Reliability and disaster recovery](/cloud/reliability-and-dr)
