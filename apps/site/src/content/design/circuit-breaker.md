---
title: Circuit breaker
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Michael Nygard, Release It!, Pragmatic Bookshelf, 2018
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Chris Richardson, "Circuit breaker", microservices.io
---

A [[circuit breaker]] stops calling a dependency that keeps failing, so the dependency gets room to recover and your service does not spend its resources waiting. It is the standard answer to a cascading failure.

:::plain[In plain terms]
In plain terms, a [[circuit breaker]] stops calling a dependency that keeps failing, so its failure does not cascade into yours.
:::

## Requirements

- Stop sending calls to a dependency that is failing.
- Let the dependency recover without a flood of retries.
- Decide what the caller returns while the breaker is open.

## Core entities

- **Closed:** calls pass through, failures are counted.
- **Open:** calls fail fast, no call is sent.
- **Half-open:** a few trial calls decide whether to close again.
- **Threshold:** the failure rate that trips the breaker.

## High-level design

In the closed state, calls pass and the breaker counts failures. Past the threshold, it opens and returns an error at once without calling the dependency. After a cool-off, it goes half-open and lets a few trial calls through: a success closes it, a failure reopens it.

The point is to fail fast while the dependency is down, instead of holding threads that wait for a timeout.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

A breaker with no fallback turns every open-circuit call into a failure, so the feature is simply down. Decide what the caller returns: a cached answer, a default, or a clear error the product can show.

Size the threshold by the dependency, and remember that a slow dependency trips a breaker only if there is a timeout to turn slowness into a failure.

## Check yourself

:::check[Why does a circuit breaker need a fallback?]
Without one, every open-circuit call is just a failure, so the feature is down. Deciding what the caller returns, a cached answer, a default, or a clear error the product can show, is what the breaker buys, and a timeout is what turns slowness into a failure it can act on.
:::
