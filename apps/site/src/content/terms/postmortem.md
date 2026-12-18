---
tier: working
domain: observability
related: [incident, runbook, on-call, alert]
last_reviewed: 2026-12-18
---

A blameless account of an incident: what happened, the impact, the timeline, and the changes that would prevent a repeat.

## In plain terms

:::plain[In plain terms]
A [[postmortem]] is the write-up a team produces after an incident, once the fire is out. It records what broke, what users saw, a timeline of what the responders did, and the changes that should stop it happening again. Blameless means it describes the system and the decisions, not the person, so people report honestly instead of hiding mistakes.
:::

## A concrete example

After a 03:10 checkout outage, the postmortem lists a config change merged at 02:55, the error rate rising from 0.1 to 8 percent at 03:08, the page at 03:10, a rollback at 03:20 and recovery at 03:25. The impact is about 12 minutes of failed checkouts. The action items are a canary gate on config changes and an alert on error rate, each with an owner and a date.

## Where you meet it

You meet postmortems wherever systems are run seriously: Google, Amazon and Cloudflare publish parts of theirs, and tools such as Jeli, PagerDuty and FireHydrant help write the timeline. The write-up usually lives as a document in the team wiki, linked from the incident record and reviewed in a meeting.

## Related terms

- [[incident]]
- [[runbook]]
- [[on-call]]
- [[alert]]

## Used in

- [Operating a service](/software/operating-a-service)
- [Observability and operations](/cloud/observability-and-ops)
