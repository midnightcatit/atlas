---
title: How a durable workflow engine works
last_reviewed: 2026-12-16
references:
  - Temporal documentation, docs.temporal.io
  - AWS Step Functions documentation, docs.aws.amazon.com
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

A durable [[workflow engine]] runs a long, multi-step process as ordinary code and records every step, so a crash resumes the process instead of restarting it. An order that ships in three days, a payment that settles, a signup that waits for a human, all read as a sequence.

:::hurry[In a hurry]
A durable [[workflow engine]] runs a long, multi-step process as ordinary code and records every step, so a crash resumes the process instead of restarting it. The history is the design: it is the durable record that lets the engine replay the function to the exact point it reached, so the workflow is ordinary code and not a hand-written state machine. Determinism is the price: no random, no direct clock, no direct network call in the workflow body, or the replay takes a different branch, so all of that lives in an activity. Each activity must be idempotent, because it is retried. And the history is retained, so a looping workflow grows it without bound, which is why a long loop goes in a child workflow with a fresh history. An activity is a side effect run with retry, and a timer is a durable wait, not a sleep in memory.
:::

:::plain[In plain terms]
A workflow engine runs a long process step by step and writes down each step. If the machine dies, it reads its notes and carries on from where it stopped, instead of starting the whole process again.
:::

## Requirements

### Above the line

- Run a multi-step process as code.
- Survive a crash and resume.
- Retry a failed step.

### Below the line

- Record every decision and event.
- Keep the code deterministic for replay.
- Wait for a timer or a signal.

## Core entities

- **Workflow:** the process, written as code.
- **History:** the append-only record of decisions and events.
- **Activity:** a side effect, run with retry.
- **Signal:** an external event sent into a workflow.
- **Timer:** a durable wait, not a sleep in memory.

## API

The workflow is normal code; the engine records what it does. Side effects are activities.

```text
charge = activity(chargeCard, { id })
await sleep(3 * days)
if (signal("cancelled")) refund(charge)
```

## High-level design

1. The client starts a workflow with an input.
2. The engine records the start event.
3. The workflow function runs and calls an activity.
4. The engine records the activity result.
5. After a crash it replays the history and continues at the next step.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of following a recipe that takes three days of waiting, and writing down every step as you go. If the kitchen loses power halfway, you do not start the recipe over; you read your notes, see exactly where you were, and carry on from there. That is a durable workflow engine: it runs a long process step by step, keeps a record of each step, and resumes from that record after a crash.

The first idea is the record. Every decision and every external result is written down, so the whole process can be re-walked later. The code itself is just ordinary code, not a tangle of special states, because the record is what remembers the path.

The second idea is why the code must behave the same way each time it is walked. After a crash, the engine replays the code from the start, reading the record to retake the same turns, and stops at the first step not yet recorded. If the code did something different the second time, like reading the clock or flipping a coin, it would take a different turn and the record would no longer fit. So anything uncertain is pushed out to a separate step that can be recorded.

The third idea is those separate steps. The risky, real-world actions, like charging a card or sending a message, are done outside the recorded body, and because a step can be retried, each one must be safe to run twice.

The last idea is a subtle trap: the record is kept forever, so a process that loops a million times grows its record without limit. A long loop is therefore moved into its own smaller process with its own fresh record. The one idea: record every step so a crash resumes rather than restarts, keep the repeated code identical, make the outside steps safe to retry, and keep records from growing without end.
:::

The history is the design: it is the durable record that lets the engine replay the function to the exact point it reached, so the workflow is ordinary code and not a hand-written state machine. Determinism is the price: no random, no direct clock, no direct network call in the workflow body, or the replay takes a different branch, so all of that lives in an activity. Each activity must be idempotent, because it is retried. And the history is retained, so a looping workflow grows it without bound, which is why a long loop goes in a child workflow with a fresh history.

## Check yourself

:::check[Why must the workflow body be deterministic?]
The engine replays the history to reach the exact point, so a random number, a direct clock read, or a network call would take a different branch. All of that lives in an activity, and each activity is idempotent because it is retried.
:::
