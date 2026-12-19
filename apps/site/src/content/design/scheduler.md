---
title: How a scheduler and orchestrator works
last_reviewed: 2026-12-16
references:
  - Kubernetes documentation, kubernetes.io/docs
  - Brendan Burns et al., "Borg, Omega, and Kubernetes", ACM Queue, 2016
  - Google SRE Book, sre.google
---

A scheduler and orchestrator decides which machine runs each workload and restarts it when it dies. You declare the state you want, ten replicas of a service, and the [[control plane]] works to make reality match.

:::hurry[In a hurry]
A scheduler and orchestrator decides which machine runs each workload and restarts it when it dies. You declare the state you want, ten replicas of a service, and the [[control plane]] works to make reality match, so the interface is a declaration rather than a command. Reconciliation is the design: a level-based loop that compares the declared state to reality and closes the gap, instead of a one-shot command that can be lost. One leader runs the loop, held by a lease, so two controllers do not fight over the same work. The parts that bite are the probes. A liveness check that is too strict restarts a healthy instance in a loop, and a readiness check that is too loose sends traffic to a process that is not yet warm, so the two are kept separate and honest. Add backoff and jitter to a restart, and pin the version, so a rollback is a change of one field.
:::

:::plain[In plain terms]
You tell the orchestrator what should be running, and it finds machines for it, starts it, and restarts it if it dies. You describe the goal, and it keeps the goal true.
:::

## Requirements

### Above the line

- Place each workload on a machine.
- Restart a workload that fails.
- Run jobs on a schedule.

### Below the line

- Keep the desired count of replicas.
- Roll out a new version without downtime.
- Detect a healthy instance before routing to it.

## Core entities

- **Workload:** the thing to run, a container or a job.
- **Desired state:** the declaration of what should run.
- **Observed state:** what is actually running.
- **Controller:** the loop that reconciles the two.
- **Probe:** the check that decides health.

## API

The interface is a declaration, not a command. You apply the state you want.

```text
replicas: 10
image: app:v2.4.1
livenessProbe: /healthz
readinessProbe: /ready
```

## High-level design

1. The client applies the desired state.
2. The controller reads the desired and the observed state.
3. It schedules any missing workload onto a node.
4. A worker node runs it and reports its health.
5. The controller repeats the loop, restarting what fails.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of telling a building manager what you want, rather than giving orders one at a time. You say I want ten lamps lit in this room and three in that one, and the manager quietly makes it so: adding a lamp where one is missing, replacing one that burns out, and coming back to check again and again. If you were not looking when a lamp went out, it still gets fixed, because the manager is comparing what should be with what is, not reacting to a single message. That is a scheduler and orchestrator.

The first idea is the loop. The manager does not wait for a command to fix a lamp; they repeatedly compare the wish list with the room and close the gap. That is why a lost message does not matter: the next pass sees the difference and fixes it. A one-time command could be dropped, but a loop that keeps checking cannot.

The second idea is that only one manager acts at a time. If two managers worked the same room, they might double up or undo each other. So one holds the job for a while, checked by a lease that expires if they stop, and then someone else takes over.

The third idea is the health checks, and they are where things go wrong. One check decides if an instance is alive; set it too strict and the manager keeps killing and restarting a perfectly good one. Another decides if an instance is ready to take visitors; set it too loose and traffic floods a process that is not warmed up. So two checks are kept apart, and each is honest about what it really means.

The last idea is a gentle comeback after a failure. When a restart happens, the retries are spread out rather than fired at once, and the running version is pinned, so undoing a bad change is one small edit. The one idea: declare the goal, reconcile it in a loop, and keep the health checks honest.
:::

Reconciliation is the design: a level-based loop that compares the declared state to reality and closes the gap, instead of a one-shot command that can be lost. One leader runs the loop, held by a lease, so two controllers do not fight. The parts that bite are the probes: a liveness check that is too strict restarts a healthy instance in a loop, and a readiness check that is too loose sends traffic to a process not yet warm, so keep them separate and honest. Add backoff and jitter to a restart, and pin the version, so a rollback is a change of one field.

## Check yourself

:::check[Why is reconciliation a level-based loop rather than a one-shot command?]
The loop compares the declared state to reality and closes the gap, so a lost or duplicate command does not leave the system wrong. One leader holds the loop by a lease, and the liveness and readiness probes are kept separate and honest.
:::
