---
title: Load shedding
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Google, "Site Reliability Engineering", O'Reilly, 2016, "Handling Overload"
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Amazon Web Services, "Using load shedding to avoid overload", aws.amazon.com/builders-library
---

[[Load shedding]] drops some work on purpose when demand exceeds capacity, so the requests that are served still succeed. Serving half the requests well beats serving all of them too slowly to finish.

:::hurry[In a hurry]
[[Load shedding]] drops or rejects low-priority work under overload, so the requests the system does serve still succeed. A system at more than its capacity can either answer a subset well or slow down for everyone until nothing finishes, and shedding takes the first option on purpose, which is why it is a decision made before the spike and not during it. Work is ranked in advance, background jobs first, then optional reads, and only then user requests, because under overload there is no time to rank. The rejection has to be clear and early: a 429 or 503 with a retry hint tells the caller what happened, and shedding at the front door keeps the cost of a rejected request near zero instead of spending a thread on it. The failure that bites is accepting everything, so queues grow, latency climbs for all, and every request times out. The trade-off is deliberately failing some callers to keep the rest working.
:::

:::plain[In plain terms]
In plain terms, [[load shedding]] drops the least important work under overload, so the requests that are served still succeed.
:::

## Requirements

- Keep the served requests succeeding when demand exceeds capacity.
- Drop the least important work first.
- Reject clearly, so the caller can back off and retry.

## Core entities

- **Priority:** the rank that decides what is shed first.
- **Admission control:** the gate that rejects work at the front door.
- **Rejection:** the clear status a shed request gets.

## High-level design


:::beginner[Like I'm new]
When a system is asked to do more than it can, it has two bad options and one good one. It can try to do everything and slow down until nothing finishes, or it can refuse some work on purpose so the rest still works. Load shedding is the second choice: dropping a little to save the whole.

The key is deciding in advance what to drop. Work is sorted into levels of importance, the least important is dropped first, and only if the pressure keeps rising are more important things refused. The levels have to be set ahead of time, because in the middle of a rush there is no moment to stop and sort. The refused requests get a clear answer, a message that says try again shortly, so the caller knows what happened rather than waiting forever.

It also matters when the refusal happens. Turning work away at the door is almost free, while accepting it and then failing later has already used up a worker. So the system sheds early and plainly. The failure it prevents is the one where everything is accepted, the queues grow, and every single request ends up timing out, which is worse than refusing a few. Think of a busy restaurant that stops taking new reservations when the kitchen is full, rather than seating everyone and serving nobody well. The one idea to carry: decide what matters ahead of time, refuse the rest early and clearly, and keep the served requests succeeding.
:::
Rank the work, then shed from the bottom: background jobs first, then optional reads, and only then user requests. Reject with a status such as 429 or 503 and a Retry-After hint.

A status alone does not delay a retry, because a caller can resend at once, so the client must apply backoff on top of the hint. Shed at the front door, before the work takes a thread, so the cost of a rejected request stays near zero.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Accepting everything is the trap: under a spike the queue grows, latency climbs for every request, and all of them time out, so the system fails completely instead of shedding a little. Shed early and explicitly.

Decide the priorities before the incident, because under overload there is no time to rank, and every caller believes their request is the important one.

## Check yourself

:::check[Why must shedding happen early and explicitly?]
Accepting everything under a spike grows the queue and times out every request, so the system fails completely instead of shedding a little. The priorities have to be set before the incident, since under overload there is no time to rank.
:::

:::quiz[What does load shedding protect?]
+ The requests that matter, by refusing the ones that do not before the queue grows
- Every request, by serving all of them
- The producer, by slowing it down
! Shedding early keeps the system serving its priority traffic instead of timing out everything. The priorities are set before the incident.
:::
