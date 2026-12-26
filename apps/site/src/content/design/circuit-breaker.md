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

:::hurry[In a hurry]
A circuit breaker watches calls to a dependency and, once too many fail, stops sending them for a while, so a failing dependency is not hammered while it recovers. A dependency that stops responding does not fail your calls, it holds them, and the held threads are what carry the failure into your service, so the breaker turns the wait into a fast failure before your own resources are gone. It has three states: closed, where calls pass and failures are counted; open, where calls fail fast without being made; and half-open, where a few trial calls decide. A success in half-open closes it again, and a failure reopens it. The failure that bites is a breaker with no fallback: when it opens, every call fails fast and the feature is simply down, so deciding what the caller returns while it is open, a cached answer, a default, or a clear error, is part of the pattern. It only trips on a slow dependency if there is a timeout to turn the slowness into a failure.
:::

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


:::beginner[Like I'm new]
A circuit breaker stops your service from calling a dependency that has gone bad. The name is from the switch in a house that trips when too much current flows, cutting the power before a fault can start a fire. Here the fault is a dependency that stops answering.

Here is the problem. When a dependency is slow, the calls to it do not fail, they wait. Each waiting call ties up a worker in your own service, and once enough of them are stuck, your service has no workers left for anything else, so it fails even for the requests that never needed that dependency. The failure spreads from the one bad dependency to everything you run.

The breaker watches the calls. While things are healthy it stays closed and lets them through. Once failures pass a threshold it trips open and stops making the calls at all, returning an error at once instead of waiting, which frees your workers. After a cool-off it goes half-open and lets a few trial calls through: if one works, it closes again, and if not, it opens again. The part people forget is what the caller should do while it is open, since a fast error is still an error; a cached answer or a sensible default often keeps the feature alive. Think of a fuse box: when one circuit overloads, the fuse cuts that circuit so the rest of the house keeps its power. The one idea to carry: fail fast instead of waiting, and decide what to return when you do.
:::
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

:::quiz[What does a circuit breaker do when a dependency keeps failing?]
+ It stops calling the dependency for a while, so the caller fails fast instead of waiting
- It retries the dependency until it recovers
- It queues the calls until the dependency returns
! An open breaker fails fast, giving the dependency room to recover and the caller a fallback, rather than piling on timeouts.
:::
