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
