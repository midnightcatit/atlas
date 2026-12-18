---
title: Sagas
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Chris Richardson, "Saga", microservices.io
  - Hector Garcia-Molina and Kenneth Salem, "Sagas", 1987
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
---

A [[saga]] runs a long business process as a sequence of local steps, one per service, with a compensating action for each. It replaces one global lock with a series of small commits that can be undone, which is how a multi-service transaction works without a [[distributed lock]].

:::plain[In plain terms]
In plain terms, a [[saga]] runs a long multi-service process as a series of local steps, each with a compensating action that undoes it.
:::

## Requirements

- Run a multi-step process across services, each step committing on its own.
- Undo the earlier steps if a later one fails.
- Stay consistent without holding a lock across services.

## Core entities

- **Step:** one local transaction in one service.
- **Compensation:** the action that undoes a step.
- **Orchestrator:** the component that drives the steps, or a choreography of events.
- **Saga state:** where the process is, so a crash resumes rather than restarts.

## High-level design

The saga runs step one, then step two, and so on. Each step commits. If a step fails, the saga runs the compensations for the steps already done, in reverse order, leaving the system consistent without a rollback.

The orchestration can be a central coordinator, or each service can react to the previous step's event.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The naive plan forgets that a step or a compensation can fail or run twice. Every step and every compensation must be idempotent, and the saga state must be durable, so a crash resumes at the right step.

A compensation is not a rollback. It is a new action that counteracts the first, and it can itself fail, so it needs a retry and a plan for when it never succeeds. Because each step commits before the next runs, another service can observe a step that the saga later compensates, so recovery is an attempt to converge, not a guarantee that no one saw the partial state.

## Check yourself

:::check[Why is a compensation not a rollback?]
A compensation is a new action that counteracts a committed step, and it can itself fail or run twice, so it needs a retry and a plan for when it never succeeds. Because each step commits before the next, another service can observe a step the saga later compensates.
:::
