---
title: Rate limiting
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Stripe Engineering, "Scaling your API with rate limiters", 2017
  - IETF, RFC 6585, Additional HTTP Status Codes, 2012
  - Alex Xu, System Design Interview, 2020, chapter 4
---

A [[rate limit]] caps how many requests a caller may make in a window, so one caller cannot take more than their share and the system is protected. It is a small pattern with every hard part of a distributed system inside it.

:::hurry[In a hurry]
A rate limit caps how many requests a caller may make in a window, so one caller cannot take more than their share and the system is protected. It is a small pattern with every hard part of a distributed system inside it. The limiter sits in front of the handler: it builds the key from the caller and the route, checks the bucket in a shared store, and either lets the request through with a remaining count or returns 429 with a retry hint. The count lives in one shared store, so adding servers does not add allowance, and a [[token bucket]] refills at a fixed rate and lets a quiet caller spend a small burst. Two things bite. Calling the store on every request and failing closed means a store blip refuses all traffic, so the limiter becomes the outage. So each endpoint chooses: fail open for a cheap read, and keep a local per-server limit for an endpoint that guards a fragile dependency. And the check is kept atomic, so two requests cannot both spend the last token.
:::

:::plain[In plain terms]
In plain terms, a [[rate limit]] caps how many requests a caller may make in a window, so one caller cannot take more than their share.
:::

## Requirements

- Cap each caller to a number of requests per window.
- Enforce the cap across the whole fleet, not per server.
- Refuse an over-budget request with a clear status and a retry hint.

## Core entities

- **Key:** the identity the limit counts against, such as an API key.
- **Bucket:** the per-key state, how many tokens are left and when it refilled.
- **Window:** the refill rate and the capacity, which set the steady rate and the burst.

## High-level design

The limiter sits in front of the handler. It builds the key from the caller and the route, checks the bucket in a shared store, and either lets the request through with a remaining count or returns 429 with a retry hint.

The count lives in one shared store, so adding servers does not add allowance. A [[token bucket]] refills at a fixed rate and lets a quiet caller spend a small burst.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a doorman who lets each visitor in a limited number of times per hour. The count is kept in one shared book so every doorman reads the same number, and a visitor who is over the limit is turned away with a clear no and a hint of when to try again. That is rate limiting, and it is a tiny pattern that hides all the hard parts of a large system.

The first idea is the shared count. Each doorman could keep a private tally, but then a visitor could move between doors to get a fresh allowance, and hiring more doormen would quietly raise the limit. So the count lives in one place that everyone checks.

The second idea is the shape of the allowance. A plain clock window lets a visitor use their whole budget at the end of one hour and again at the start of the next, which is a double burst around the boundary. A bucket that refills slowly, with a little spare kept back, fits real traffic better: someone who has been quiet can spend a small burst.

The third idea is the decision people forget to make on purpose. If the shared book is unreachable and the doorman refuses everyone, then a small hiccup at the book closes the whole building, so the limiter becomes the outage. If instead the doorman lets everyone through when the book is down, then during a flood the limit quietly disappears and the thing it was protecting can fall over. Neither answer is right everywhere, so you choose per door: let a cheap, safe request through when the book is down, but keep a local count for a door that guards something fragile.

And the check itself must be one motion, so two doormen cannot both spend the last unit. The one idea: one shared count, spent atomically, with the failure choice made on purpose for each door.
:::

Calling the store on every request and failing closed is the trap: a store blip refuses all traffic, and the limiter becomes the outage. Failing open is not always right either, because during a spike it removes the cap and the protected service can fall over. Choose per endpoint: fail open for a cheap read, keep a local per-server limit for an endpoint that guards a fragile dependency.

Keep the check atomic, so two requests cannot both spend the last token. Run the read, the refill, and the take as one script on the store.

## Check yourself

:::check[Why must each endpoint choose whether the limiter fails open or closed?]
Calling the store on every request and failing closed means a store blip refuses all traffic, so the limiter becomes the outage. Failing open removes the cap during a spike, so a cheap read can fail open and a fragile dependency keeps a local limit.
:::

:::quiz[What does a rate limiter protect?]
+ A service from a caller that sends more than its share, by refusing the excess
- A caller from a slow service
- The network from packet loss
! The limiter caps one caller's rate so it cannot exhaust a shared service, and the refusal tells the caller when to retry.
:::
