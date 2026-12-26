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

:::hurry[In a hurry]
Retry re-sends a call that failed for a temporary reason. Backoff waits longer after each failure, and jitter randomises the wait. Together they turn retries from a second outage into a way to ride out a blip. Immediate, unlimited retries are the trap: a struggling dependency gets a storm of retries, the extra load keeps it slow, and the retries turn a small blip into a sustained outage. So the delay grows, doubling up to a cap, so the dependency sees fewer and fewer retries as it stays down, and jitter spreads the retries so many clients do not wake and fire in the same instant. Cap the attempts too, so a retry cannot run forever. And only retry calls that are safe to repeat, which means the call must be idempotent: a repeat must not double its effect. Pair the retry with a timeout, so a call that never returns still ends. The whole point is to ride out a short failure without adding to it.
:::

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

:::beginner[Like I'm new]
Think of someone calling a busy office that sometimes does not pick up. If they keep redialling the instant it fails, again and again, the office stays buried and nobody gets through. But if they hang up, wait a moment, wait a little longer each time, and add a small random pause so they are not redialling in lockstep with everyone else, the office gets room to recover and the call goes through. That is retry with backoff and jitter.

The first idea is why the wait must grow. A dependency that is struggling needs fewer calls, not more. Waiting longer after each failure gives it space, and stopping after a set number of tries keeps the caller from trying forever.

The second idea is why the wait must be scattered. If everyone backs off on the same schedule, they all wake at once and hit the office together, which is just the original storm with pauses. A little randomness spreads the retries out.

The third idea is which calls may be retried at all. Sending a request twice is harmless only if the call is safe to repeat, meaning a repeat does not double its effect. A call that charges a card or sends a message is not safe unless it is built to ignore a repeat.

The last idea is the bound on the other side. A retry is useless if the first call never comes back, so a retry is paired with a timeout, so every attempt ends one way or another. The one idea: wait longer each time, scatter the waiting, cap the tries, and only retry what is safe to repeat.
:::

Immediate, unlimited retries are the trap: a struggling dependency gets a storm of retries, the extra load keeps it slow, and the retries turn a small blip into a sustained outage. Back off, cap the attempts, and add jitter.

Pair the retry with a timeout, so a call that never returns still ends, and with [[idempotency]], so a repeated call does not double its effect.

## Check yourself

:::check[Why do retries need a cap, jitter, a timeout, and idempotency?]
Immediate and unlimited retries turn a small blip into a storm on a struggling dependency. Capping and backing off bound the load, the timeout ends a call that never returns, and idempotency stops a repeated call doubling its effect.
:::

:::quiz[Why add jitter to a retry backoff?]
+ So many clients do not retry at the same instant and form a new spike
- So the retry is faster
- So the retry count is lower
! Without jitter, clients that failed together retry together. Randomizing the delay spreads the retries out.
:::
