---
title: Timeouts and deadlines
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Amazon Web Services, "Timeouts, retries and backoff with jitter", aws.amazon.com/builders-library
  - Google, "Site Reliability Engineering", O'Reilly, 2016
  - gRPC documentation, "Deadlines"
---

A timeout bounds how long a call may take. Without one, a slow dependency holds your thread or connection until something else breaks. A deadline is a timeout that travels with the request, so the whole chain finishes inside one budget.

:::plain[In plain terms]
In plain terms, a timeout bounds how long a call may take, so a slow dependency cannot hold your thread forever.
:::

## Requirements

- Bound every call, so no call waits forever.
- Make the bound travel through the call chain, so every hop respects it.
- Make the inner call's bound shorter than the outer one.

## Core entities

- **Connect timeout:** how long to wait for a connection.
- **Read timeout:** how long to wait for the response.
- **Deadline:** the absolute time the whole request must finish by.

## High-level design

Set a timeout on every call to a dependency, and make it shorter than the caller's own deadline, so the caller gives up only after the inner call has. A deadline propagates the remaining budget down the chain, so each hop knows how much time is left.

The innermost call gets the shortest bound, and the outermost the longest.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

No timeout, or a timeout longer than the caller waits, is the trap: the work continues after the client has given up, so the resources are spent on a response no one will read. Bound every hop, and make the deadline shrink as the request travels.

A timeout is also what turns a slow dependency into a failure a [[circuit breaker]] can act on, so the two patterns belong together.

## Check yourself

:::check[Why should the deadline shrink as a request travels?]
A timeout longer than the caller waits leaves the work running for a response no one will read. Bounding every hop and shrinking the deadline spends the budget where it is still useful, and makes a slow dependency fail so a circuit breaker can act.
:::
