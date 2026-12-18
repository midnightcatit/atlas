---
title: Retry and backoff
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Amazon Web Services, "Timeouts, retries and backoff with jitter", aws.amazon.com/builders-library
  - Michael Nygard, Release It!, Pragmatic Bookshelf, 2018
  - Google, "Site Reliability Engineering", O'Reilly, 2016
---

Retry re-sends a call that failed for a temporary reason. Backoff waits longer after each failure, and jitter randomises the wait. Together they turn retries from a second outage into a way to ride out a blip.

:::plain[In plain terms]
In plain terms, retry re-sends a call that failed for a temporary reason, and [[backoff]] waits longer each time so the dependency can recover.
:::

## Requirements

- Recover from a transient failure without human help.
- Give a struggling dependency room to recover.
- Stop retrying after a bound, so a retry cannot run forever.

## Core entities

- **Attempt:** one try at the call.
- **Backoff:** the growing delay between attempts.
- **Jitter:** the random part added to the delay.
- **Cap:** the maximum delay and the maximum attempts.

## High-level design

On a transient failure, wait, then try again. Each failure doubles the wait up to a cap, so the dependency sees fewer and fewer retries as it stays down. Add jitter so many clients do not wake and retry in the same instant.

Only retry calls that are safe to repeat, which means the call must be idempotent.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Immediate, unlimited retries are the trap: a struggling dependency gets a storm of retries, the extra load keeps it slow, and the retries turn a small blip into a sustained outage. Back off, cap the attempts, and add jitter.

Pair the retry with a timeout, so a call that never returns still ends, and with [[idempotency]], so a repeated call does not double its effect.

## Check yourself

:::check[Why do retries need a cap, jitter, a timeout, and idempotency?]
Immediate and unlimited retries turn a small blip into a storm on a struggling dependency. Capping and backing off bound the load, the timeout ends a call that never returns, and idempotency stops a repeated call doubling its effect.
:::
