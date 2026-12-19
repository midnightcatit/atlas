---
title: Design an online judge
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - LeetCode, "How the judge works", 2024
  - Betsy Beyer et al., Site Reliability Engineering, O'Reilly, 2016
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - NIST, "Container security", 2024
---

An online judge runs untrusted code safely and scores it under load. A submission is a program written by a stranger, and it must run in a sandbox that cannot harm the host or reach the network, with a time and memory limit, against a set of test cases. The design is a queue of submissions, a pool of sandboxed runners, and a scoring step.

:::hurry[In a hurry]
An online judge runs untrusted code safely and scores it under load. A submission is a program written by a stranger, and it must run in a sandbox that cannot harm the host or reach the network, with a time and memory limit, against a set of test cases. The design is a queue of submissions, a pool of sandboxed runners, and a scoring step. The sandbox is the design, and it is a [[bulkhead]]: each run gets a fresh, disposable environment with no network, a read-only filesystem, a CPU and memory cap, and a wall-clock timeout, so a runaway program is contained and killed. Runs are queued, because submissions burst during a contest, and the [[message queue]] absorbs the spike while a bounded pool of runners drains it. The failure that bites is the escape: a sandbox weakness lets code reach the host or another run, so the runners are themselves isolated, one per container, and the host is treated as untrusted. Time and memory are enforced by the sandbox, not the program, because the program cannot be trusted to stop.
:::

:::plain[In plain terms]
People submit code, and the site runs it against test cases to see if it passes. The code is from strangers, so it runs in a locked-down box that cannot touch the rest of the system or the internet, and it is stopped if it runs too long or uses too much memory.
:::

## Requirements

- Accept a submission: code, language, and problem.
- Run it against hidden test cases in a sandbox.
- Enforce a time limit and a memory limit.
- Isolate runs so one cannot affect another or the host.
- Score the result and report pass or fail per case.

Below the line: leaderboards, contest mode, and a code editor. The workload is untrusted and bursty, so the design is a queue plus a disposable sandbox per run. Isolation and limits are the whole point; a fast wrong answer is worse than a slow right one.

## Core entities

- **Submission:** the code, the language, and the problem.
- **Test case:** an input and an expected output.
- **Run:** one execution of a submission against one case, with a result.
- **Sandbox:** the isolated environment a run executes in.

## API

```http
POST /v1/submissions   { "problem": "p_1", "lang": "py", "code": "..." }
GET  /v1/submissions/{id}
```

```json
{ "status": "accepted", "cases": [ { "id": 1, "result": "pass" } ] }
```

The submission returns an id; the status is polled until the runs finish and the score is computed.

## High-level design

1. A submission is written and enqueued to a [[message queue]].
2. A runner picks it up and runs each test case in a fresh sandbox, one case per run.
3. Each run executes under a time and memory limit.
4. Results are collected and the submission is scored.
5. Each sandbox is destroyed, so nothing carries over from one run to the next.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a public kitchen where strangers are allowed to cook. You do not hand them the keys to the building. Each cook gets a small, sealed kitchen with no door to the rest of the house, no outside phone line, and a timer: when the time runs out, the kitchen is closed and thrown away, and the next cook gets a fresh one. That is an online judge: it runs strangers' code in boxes that cannot harm anything else.

The first idea is the sealed box. A program from a stranger could do anything a careless or hostile author wants, so it never runs on the real machine. It gets its own environment, cut off from the network, with a filesystem it cannot write to and a hard cap on how much processor and memory it may use. When it finishes, the box is destroyed, so nothing it did carries over to the next submission.

The second idea is the queue. Submissions do not arrive at a steady rate; during a contest they pour in at once. So they line up, and a fixed pool of runners takes them one at a time. The line soaks up the burst, and the pool keeps the machine from being swamped.

The third idea is treating your own machines as if they were hostile too. A clever program might find a hole in the sealed box and reach out. So the runners are boxed as well, one per container, each cut off from the others, and nothing trusts the machine it runs on. The limits on time and memory are set by the sealed box itself, never by the program, because a program cannot be trusted to stop on its own. The one idea: run untrusted code in a sealed, disposable box, queue the work to absorb the bursts, and trust nothing.
:::

The sandbox is the design, and it is a [[bulkhead]]: each run gets a fresh, disposable environment with no network, a read-only filesystem, a CPU and memory cap, and a wall-clock timeout, so a runaway program is contained and killed. Runs are queued, because submissions burst during a contest, and the queue absorbs the spike while a bounded pool of runners drains it. The failure that bites is the escape: a sandbox weakness lets code reach the host or another run, so the runners are themselves isolated, one per container or VM, and the host is treated as untrusted. Time and memory are enforced by the sandbox, not the program, because the program cannot be trusted to stop.

## Check yourself

:::check[Why is the sandbox a bulkhead, and why is the host untrusted?]
Each run gets a fresh and disposable environment with no network, a read-only filesystem, and CPU, memory, and time caps, so a runaway program is contained. A sandbox escape could reach the host or another run, so the runners are isolated too.
:::
