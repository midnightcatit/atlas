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

:::hurry[In a hurry]
A timeout bounds how long a call may take. Without one, a slow dependency holds your thread or connection until something else breaks. A deadline is a timeout that travels with the request, so the whole chain finishes inside one budget, and each hop knows how much time is left. No timeout, or a timeout longer than the caller waits, is the trap: the work continues after the client has given up, so the resources are spent on a response no one will read, and a small slowdown quietly becomes a pile-up. So bound every hop, and make the deadline shrink as the request travels, so the innermost call gets the shortest bound and the outermost the longest. A timeout is also what turns a slow dependency into a failure a [[circuit breaker]] can act on, so the two patterns belong together, and the timeout is the thing the breaker watches.
:::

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

:::beginner[Like I'm new]
Think of waiting in line for a counter that has clearly stopped moving. If you never give up, you stand there for the rest of the day while the line behind you grows and the person you were going to talk to stays buried. A timeout is a rule that says you wait only so long, then you leave, freeing yourself and not making the pile worse. A deadline is the same idea carried along with the whole errand, so every stop knows how much time remains.

The first idea is why a bound matters. Without one, a slow dependency quietly holds a connection or a worker until something else falls over. Forcing every call to end eventually keeps one slow part from draining the rest.

The second idea is that the bound has to be passed along. If the outer errand has ten seconds left and an inner stop asks to wait thirty, the inner one can outlive the whole errand and leave work running for an answer no one is waiting for. So each stop gets a little less time than the one that called it, and the whole chain finishes inside its budget.

The third idea is what this buys beyond tidiness. A call that times out becomes a clear failure, and a clear failure is something a system can react to, like pausing calls to a dependency that keeps timing out until it recovers. The timeout is what gives that circuit a signal to act on. The one idea: bound every call, shrink the bound as it travels, and let a timeout turn a slowdown into a clean failure.
:::

No timeout, or a timeout longer than the caller waits, is the trap: the work continues after the client has given up, so the resources are spent on a response no one will read. Bound every hop, and make the deadline shrink as the request travels.

A timeout is also what turns a slow dependency into a failure a [[circuit breaker]] can act on, so the two patterns belong together.

## Check yourself

:::check[Why should the deadline shrink as a request travels?]
A timeout longer than the caller waits leaves the work running for a response no one will read. Bounding every hop and shrinking the deadline spends the budget where it is still useful, and makes a slow dependency fail so a circuit breaker can act.
:::

:::quiz[What does a timeout prevent?]
+ Work that runs for a response no one is waiting for, and a slow dependency that never fails
- A dependency from being slow
- Retries from happening
! A timeout ends a call that will not return, freeing the caller and turning slowness into a failure a breaker can act on.
:::
