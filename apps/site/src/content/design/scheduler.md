---
title: How a scheduler and orchestrator works
last_reviewed: 2026-12-16
references:
  - Kubernetes documentation, kubernetes.io/docs
  - Brendan Burns et al., "Borg, Omega, and Kubernetes", ACM Queue, 2016
  - Google SRE Book, sre.google
---

A scheduler and orchestrator decides which machine runs each workload and restarts it when it dies. You declare the state you want, ten replicas of a service, and the [[control plane]] works to make reality match.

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

Reconciliation is the design: a level-based loop that compares the declared state to reality and closes the gap, instead of a one-shot command that can be lost. One leader runs the loop, held by a lease, so two controllers do not fight. The parts that bite are the probes: a liveness check that is too strict restarts a healthy instance in a loop, and a readiness check that is too loose sends traffic to a process not yet warm, so keep them separate and honest. Add backoff and jitter to a restart, and pin the version, so a rollback is a change of one field.

## Check yourself

:::check[Why is reconciliation a level-based loop rather than a one-shot command?]
The loop compares the declared state to reality and closes the gap, so a lost or duplicate command does not leave the system wrong. One leader holds the loop by a lease, and the liveness and readiness probes are kept separate and honest.
:::
