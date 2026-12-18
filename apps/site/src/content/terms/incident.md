---
tier: working
domain: observability
kind: concept
related: [postmortem, on-call, slo, error budget]
last_reviewed: 2026-12-18
---

A service problem that affects users and needs a coordinated response.

## In plain terms

:::plain[In plain terms]
An incident is a service problem that hurts users and needs a coordinated response, not just a single fix. It has a start, a stretch of response in which the first job is to stop the bleeding and only then find the cause, and an end when users are served again. Afterwards the team writes down what happened, so the same failure is less likely next time.
:::

## A concrete example

A checkout service starts returning errors at a high rate. The on-call engineer is paged, declares an incident, and puts a note on the status page so customers can see it. They mitigate first by rolling back the last deploy, which restores service in ten minutes, and only then look for the cause. Days later a [[postmortem]] lays out the timeline, the root cause, and a short list of changes, each with an owner, so the incident leaves something behind besides a scare.

## Where you meet it

You meet incidents on any team that runs a live service: the pager, the incident channel, the status page customers read, and the review that follows. The response follows a pattern, manage the incident, communicate, mitigate, then investigate, and the goal of mitigating first is to stop user harm before the team fully understands the cause. It is closely tied to the reliability targets the team has set and to the [[error budget]] that says how much failure is allowed.

## Related terms

- [[postmortem]]
- [[on-call]]
- [[slo]]
- [[error budget]]

## Used in

- [47 Operating a service](/software/operating-a-service)
