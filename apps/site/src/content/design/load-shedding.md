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
