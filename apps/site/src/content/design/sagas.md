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

:::hurry[In a hurry]
A saga runs a long business process as a sequence of local steps, one per service, with a compensating action for each. It replaces one global lock with a series of small commits that can be undone, which is how a multi-service transaction works without a [[distributed lock]]. Each step commits on its own, and if a step fails the saga runs the compensations for the steps already done, in reverse order, leaving the system consistent without a rollback. The naive plan forgets that a step or a compensation can fail or run twice. Every step and every compensation must be idempotent, and the saga state must be durable, so a crash resumes at the right step rather than restarting from the start. And a compensation is not a rollback: it is a new action that counteracts the first, and it can itself fail, so it needs a retry and a plan for when it never succeeds. Because each step commits before the next runs, another service can observe a step that the saga later compensates, so recovery is an attempt to converge, not a guarantee that no one saw the partial state.
:::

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

:::beginner[Like I'm new]
Think of booking a trip that needs a flight, a hotel, and a car, each booked by a different company that only knows its own part. You cannot freeze all three companies while you decide, so you book them one at a time. If the car later falls through, you do not rewind time; you call the airline and the hotel and cancel what you booked, one by one, in reverse. That is a saga: a long process run as a string of small, separate commits, each with a way to undo it.

The first idea is why not one big lock. Holding a lock across several companies would stall everything and is not even possible if they are separate businesses. So you accept that each step is final when it commits, and you handle failure by undoing steps, not by preventing them.

The second idea is what undoing really is. A cancellation is not a rewind. It is a brand new action that counteracts the first, and it can fail just like anything else. So each undo needs its own retry and its own plan for the case where it never succeeds, which means someone has to be told.

The third idea is that each step must be safe to repeat, and the process must remember where it is. If a crash happens, the saga cannot start over from the top, because the first flight is already booked. So it records its progress and resumes at the right step, and each step and each undo can be safely run again.

The last idea is that this is not a clean rewind. Because each step is committed as it goes, someone else may have seen a step that is later undone. So recovery is a steady push back toward consistent, not a promise that no one ever glimpsed the middle. The one idea: run the process in steps, commit each, and undo with new actions that are themselves safe to retry.
:::

The naive plan forgets that a step or a compensation can fail or run twice. Every step and every compensation must be idempotent, and the saga state must be durable, so a crash resumes at the right step.

A compensation is not a rollback. It is a new action that counteracts the first, and it can itself fail, so it needs a retry and a plan for when it never succeeds. Because each step commits before the next runs, another service can observe a step that the saga later compensates, so recovery is an attempt to converge, not a guarantee that no one saw the partial state.

## Check yourself

:::check[Why is a compensation not a rollback?]
A compensation is a new action that counteracts a committed step, and it can itself fail or run twice, so it needs a retry and a plan for when it never succeeds. Because each step commits before the next, another service can observe a step the saga later compensates.
:::

:::quiz[How does a saga keep a multi-service operation consistent?]
+ Each step commits, and a later failure is undone by a compensating action, not a rollback
- It holds locks across every service until all steps commit
- It rolls every step back atomically
! A saga commits each step and compensates on failure, because a distributed rollback across services is not available.
:::
