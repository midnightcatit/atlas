---
title: How a rate limiter works
last_reviewed: 2026-12-16
references:
  - Cloudflare Rate Limiting documentation, developers.cloudflare.com
  - Alex Xu, System Design Interview, 2020
  - Envoy rate limit documentation, envoyproxy.io
---

A [[rate limiter]] caps how many requests a client may make in a window. It counts them against a rule and returns 429 too many requests when the budget is spent, so one caller cannot take down a shared system or abuse an API.

:::hurry[In a hurry]
A rate limiter caps how many requests a client may make in a window. It counts them against a rule and returns 429 too many requests when the budget is spent, so one caller cannot take down a shared system or abuse an API. The shared counter is the design, and the check must be one atomic step: a read, a compare, and a write in three round trips races under load, so the whole check is one increment or one small script. A [[token bucket]] refills at a rate and allows a burst, which fits real traffic better than a hard fixed window that lets a double burst across the boundary. Watch the hot key: a route everyone shares concentrates on one shard, so the key is chosen to match the abuse. And decide up front whether a limiter whose store is down fails open, letting traffic through, or closed, blocking everything. The limiter sits before the handler, so an over-budget request never reaches the service.
:::

:::plain[In plain terms]
A rate limiter gives each caller a budget of requests per window. Ask for more than the budget and you get a 429, so no single caller can flood the system.
:::

## Requirements

### Above the line

- Cap requests per client or resource.
- Share the count across many servers.
- Return a clear rejection.

### Below the line

- Allow a controlled burst.
- Keep the check to one fast operation.
- Decide fail-open or fail-closed.

## Core entities

- **Key:** what the limit is counted against, a client or a route.
- **Window:** the time span the budget covers.
- **Token:** one unit of budget.
- **Bucket:** the store of tokens for a key.
- **Rule:** the limit, like 100 per minute.

## API

The gateway asks the limiter before it does any work, and the limiter answers allow or reject.

```text
INCR   rl:{client}:{minute}
EXPIRE rl:{client}:{minute} 60
-> allow if count <= 100, else 429
```

## High-level design

1. A request arrives with a client key.
2. The limiter reads the counter for that key.
3. It refills tokens by the elapsed time, for a [[token bucket]].
4. If a token is available it decrements and allows the request.
5. Otherwise it returns 429 with a retry hint.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a bouncer at a door with a rule: each guest may go in a certain number of times per hour. The bouncer does not keep a separate tally at every door; there is one shared list, so it does not matter which door a guest uses. When a guest's tally is used up, they are turned away with a clear no. That is a rate limiter: a shared count that stops one caller from taking more than their share.

The first idea is that the count must be one number shared everywhere. If each server kept its own tally, adding servers would quietly hand out more allowance, and a caller could spread requests around to beat the limit. So the count lives in one place that every server checks.

The second idea is that the check has to happen in a single motion. If reading the count, deciding, and writing it back are three separate steps, two requests can arrive between them, both see the last unit, and both take it. The fix is to do the whole thing as one operation on the shared store, so nothing slips in between.

The third idea is the shape of the allowance. A plain window lets a caller use their whole budget at the end of one window and again at the start of the next, a double burst across the line. A bucket that refills slowly and holds a little spare fits real traffic better, because a caller who has been quiet can spend a small burst.

Two small calls remain. A single route that everyone shares lands on one shard and becomes a hot spot, so the key is chosen to match the abuse you are stopping. And when the shared store is down, you must decide in advance whether the door stays open or shuts, because either choice is a real one. The one idea: keep one shared count, spend it in a single atomic step, and choose the key and the failure mode on purpose.
:::

The shared counter is the design, and the check must be one atomic step. A read, a compare, and a write in three round trips races under load, so do the whole check in one increment or one small script. A token bucket refills at a rate and allows a burst, which fits real traffic better than a hard fixed window that lets a double burst across the boundary. Watch the hot key: a route everyone shares concentrates on one shard, so pick the key to match the abuse. And decide up front whether a limiter whose store is down fails open, letting traffic through, or closed, blocking everything.

## Check yourself

:::check[Why must the limiter check be one atomic step?]
A read, a compare, and a write in three round trips races under load, so two requests can both spend the last token. One increment or one small script on the store removes the gap, and the key is chosen to match the abuse.
:::
