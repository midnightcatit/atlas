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

Calling the store on every request and failing closed is the trap: a store blip refuses all traffic, and the limiter becomes the outage. Failing open is not always right either, because during a spike it removes the cap and the protected service can fall over. Choose per endpoint: fail open for a cheap read, keep a local per-server limit for an endpoint that guards a fragile dependency.

Keep the check atomic, so two requests cannot both spend the last token. Run the read, the refill, and the take as one script on the store.

## Check yourself

:::check[Why must each endpoint choose whether the limiter fails open or closed?]
Calling the store on every request and failing closed means a store blip refuses all traffic, so the limiter becomes the outage. Failing open removes the cap during a spike, so a cheap read can fail open and a fragile dependency keeps a local limit.
:::
