---
tier: working
domain: observability
related: [alert, on-call, incident, postmortem]
last_reviewed: 2026-12-18
---

The written steps for a known situation, such as how to roll back or fail over, so the response does not depend on one person.

## In plain terms

:::plain[In plain terms]
A [[runbook]] is a written procedure for a known situation: an alert fired, and here are the steps to check and fix it. It turns knowledge that lives in one engineer's head into a document the whole on-call rotation can follow. A good runbook says what the alert means, what to check, what to do, and when to escalate, so a tired responder at 03:00 does not have to improvise.
:::

## A concrete example

An alert "replica lag over 30 seconds" has a runbook: check the replica's CPU and disk, look for a long-running query on the primary, and if lag keeps growing, remove the replica from the read pool until it catches up. Each step carries the exact command or dashboard link. After a few incidents the guessed steps are corrected, so the next responder moves faster.

## Where you meet it

You meet runbooks attached to alerts in PagerDuty and Opsgenie, in wiki pages linked from a dashboard, and in tools such as Rundeck and Ansible that turn the steps into a script. Kubernetes operators and cloud consoles often ship their own runbooks for common failures.

## Related terms

- [[alert]]
- [[on-call]]
- [[incident]]
- [[postmortem]]

## Used in

- [Operating a service](/software/operating-a-service)
- [Observability and operations](/cloud/observability-and-ops)
