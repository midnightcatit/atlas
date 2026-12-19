---
title: Design a job scheduler
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Google, "Borg, Omega, and Kubernetes", ACM Queue, 2016
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Apache Airflow Documentation, "Scheduler", 2024
  - Betsy Beyer et al., Site Reliability Engineering, O'Reilly, 2016
---

A job scheduler runs millions of jobs on time with [[at-least-once]] execution. It is two systems in one: a timer that fires a job at its time, and a dispatcher that places it on a worker and tracks it. The hard parts are the timer at scale, one owner per job, and recovery when a worker dies.

:::hurry[In a hurry]
A job scheduler runs millions of jobs at their scheduled time with at-least-once execution. The timer is sharded, so no single node holds every job, and each firing is owned by exactly one node through a lease, so the schedule fires once. A run is a durable record, so a worker that dies is detected by a missed heartbeat and the run is retried, which is why the honest guarantee is at-least-once: a job is expected to be idempotent or carry a run id, because a retried run executes the work again. The failure that bites is a common-time stampede: millions of jobs scheduled for midnight fire at once and swamp the workers, so the scheduler spreads the firings with a small jitter and the dispatch queue absorbs the burst. A job that keeps failing goes to a [[dead letter queue]] rather than blocking the timer. The trade-off is that on-time is a target, not a promise, since jitter and retries move a firing.
:::

:::plain[In plain terms]
A scheduler runs jobs at the times you set, like a nightly backup. With millions of jobs, no single clock holds them all, so the work is split. A job must run even if a worker dies, so the system owns each firing with a lease and makes a retried run idempotent.
:::

## Requirements

- Run a job at a scheduled time or on a recurring rule.
- Execute each job at least once, and track it to completion.
- Avoid running the same job twice at the same time.
- Recover a job whose worker died mid-run.
- Handle millions of pending jobs and a burst at a common time.

Below the line: job dependencies, priorities, and retries with backoff. At-least-once is the default, so a job should be idempotent or carry a run id. A missed run is worse than a late one.

## Core entities

- **Job:** a unit of work with a schedule and a payload.
- **Trigger:** the timer that fires a job, one owner per fire.
- **Run:** one execution of a job, with a state and a worker.
- **Worker:** the process that runs a job and reports its result.

## API

```http
POST /v1/jobs   { "schedule": "0 3 * * *", "target": "..." }
GET  /v1/jobs/{id}/runs
```

```json
{ "runs": [ { "run_id": "r_9", "state": "succeeded", "started": "..." } ] }
```

The job carries a schedule; each firing creates a run, and the run's state is the durable record of what happened.

## High-level design


:::beginner[Like I'm new]
A job scheduler is the part of a system that runs tasks at set times or on a repeating schedule, without anyone pressing a button. At a small scale it is simple: a list of jobs, a clock, and something to run them. At a large scale, with millions of jobs, the difficulty is doing it without a single machine holding every job and without running anything twice by accident.

The way it holds up is by splitting the work. The list of scheduled jobs is spread across many machines, so no one machine is responsible for all of them, and when a job's time comes, exactly one machine claims that firing, using a short-lived claim so a machine that dies does not hold the job forever. Each firing is written down as a run, and the run's progress is tracked, so if the machine that was running it dies, another notices the missing heartbeat and picks the run up again.

That last part sets the honest promise: a job might run more than once, because the machine could have finished the work and died before saying so. So jobs are written to be safe to repeat. And a huge number of jobs often share the same time, like midnight, which would all arrive at once; the scheduler spreads them slightly and lets a queue absorb the rush. Think of a night shift of cleaners all given the same start time: staggering them avoids a crush at the door, and a cleaner who calls in sick has their round picked up by someone else. The one idea to carry: split the timer, claim each firing once, and make every run safe to repeat.
:::
1. The scheduler partitions jobs across nodes, each owning a slice of the timer.
2. When a job is due, the owner creates a run and takes a lock so it fires once.
3. The run is dispatched to a worker from a pool.
4. The worker executes and reports success or failure.
5. A dead worker's run is detected by a heartbeat and retried.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The timer is sharded, so no single node holds every job, and each firing is owned by exactly one node through a [[distributed lock]] with a lease. A run is a durable record, so a worker that dies is detected by a missed heartbeat and the run is retried, which is why at-least-once is the honest guarantee and jobs are expected to be idempotent. The failure that bites is the common-time stampede: millions of jobs scheduled for midnight fire at once, so the scheduler spreads the firings with a small jitter and the dispatch queue absorbs the burst rather than the workers. A job that keeps failing goes to a [[dead letter queue]].

## Check yourself

:::check[Why are jobs expected to be idempotent?]
Each run is owned by one node through a lease, and a worker that dies is detected by a missed heartbeat and the run is retried. So delivery is at-least-once and a run may happen more than once, and a stampede of firings is spread with jitter.
:::
