---
title: Design a rate limiter
last_reviewed: 2026-12-15
status: built
diagram: false
references:
  - Stripe Engineering, "Scaling your API with rate limiters", 2017
  - IETF, RFC 6585, Additional HTTP Status Codes, 2012
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy, Site Reliability Engineering, O'Reilly, 2016
---

A [[rate limiter]] is the smallest distributed system that still has every hard part in it. Hold a caller to a budget over a window, and three problems arrive at once: the counter has to be shared across every server, the servers do not agree on the time, and the check sits on the request path where a network hop is the one cost you cannot hide.

:::hurry[In a hurry]
A rate limiter is the smallest distributed system that still has every hard part in it. Hold a caller to a budget over a window, and three problems arrive at once: the counter has to be shared across every server, the servers do not agree on the time, and the check sits on the request path where a network hop is the one cost you cannot hide. The refill and the take have to be one [[atomic]] step, because a read, a compute, and a write in three calls let two concurrent requests both see the same last token and both take it. The fix is a small script the store runs on its own thread, so nothing happens between the read and the write. Keep the script small, keep a persistent connection to the store, and place the limiter in the same region as the store. The limiter is middleware that keys the limit on a caller, enforces it across the whole fleet so adding servers does not add allowance, and refuses an over-budget request with a clear status and a retry hint.
:::

:::plain[In plain terms]
A rate limiter answers one question for each request: has this caller used up their allowance for now? The count has to be one shared number across every server, and that shared count is the thing to design around.
:::

## Requirements

### Above the line

- Limit each caller to a budget of requests per window, keyed by an identity that means a caller, such as an API key, a user id, or an account.
- Enforce the limit across the whole fleet, so adding servers does not add allowance.
- Refuse an over-budget request with a clear status and a hint of when to retry.

### Below the line

- Different limits per route and per tier, so a free account gets less than a paid one.
- A small burst allowance for a client that has been quiet.
- A [[kill switch]], so an operator can turn the limit off without a deploy.

## Core entities

Three small things, and the whole design hangs on the first one.

- **Caller:** the identity the limit keys on, such as an API key or an account id.
- **Bucket:** the per-key state, how many tokens are left and when the bucket was last refilled.
- **Window:** the refill rate and the capacity, which set the steady rate and the burst size.

## API

The limiter is middleware, so its contract is the headers and the refusal. An allowed request passes through, with a few `X-RateLimit-*` headers added to the response.

```http
HTTP/1.1 200 OK
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 412
X-RateLimit-Reset: 1733212860
```

A request over budget is refused, and the refusal carries the wait:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 3
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 0
```

A small control surface lets an operator read and set a budget: `GET /limits/{key}` and `PUT /limits/{key}`. The `429` and `Retry-After` are standard (RFC 6585); the `X-RateLimit-*` names are a convention you document.

## High-level design

The limiter sits in the request path, in front of the handler.

:::figure[build-rate-limiter]

1. The request reaches the gateway and is authenticated, so the identity is known.
2. The gateway builds the limit key from scope, identity, and route.
3. It runs the [[token bucket]] check against the counter store, in one step.
4. If a token was available, the request proceeds and the response carries the remaining count.
5. If not, the gateway returns `429` and never calls the service.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a busy office with a single ledger of how many times each visitor has come today. Many receptionists across the building answer the door, but they all write in the one ledger, so a visitor cannot get a fresh allowance by walking to a different desk. The trick is that the rule must be the same everywhere and the count must be exact. That is a rate limiter, and it is a small system that contains every hard part of a big one.

The first idea is the shared count. If each receptionist kept their own tally, a visitor could go desk to desk and each one would think the day was fresh. Adding receptionists would secretly raise the limit. So the count has to be one number that everyone reads and writes.

The second idea is the timing problem. Two receptionists can look at the ledger at the same instant, both see one visit left, and both let a visitor through. The fix is to do the whole update in a single motion, as one instruction the ledger runs by itself, so nothing can happen between reading the count and lowering it.

The third idea is the refill. Instead of resetting the count at a clock boundary, which lets a visitor spend a whole allowance at the end of one period and again at the start of the next, the ledger adds allowance back slowly over time and holds a little spare for a burst. That matches real traffic.

The last idea is where this sits: it is middleware, in the request path, in front of the work. So it must be fast, in the same place as its counter, and it must key the limit on something that really means one caller. The one idea: one shared, exact count, updated in a single step, placed right in front of the work.
:::

The refill and the take have to be one [[atomic]] step. If the code reads the bucket, computes the refill, and writes it back in three calls, two concurrent requests both see the same last token and both take it. The fix is a small script the store runs on its own thread, so nothing happens between the read and the write.

```lua
-- KEYS[1] = bucket key, ARGV = capacity, rate, now
local cap  = tonumber(ARGV[1])
local rate = tonumber(ARGV[2])
local now  = tonumber(ARGV[3])
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) * rate)
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HMSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('EXPIRE', KEYS[1], math.ceil(cap / rate) + 60)
return allowed and 1 or 0
```

Keep the script small, keep a persistent connection to the store rather than reconnecting, and place the limiter in the same region as the store. The counter store itself is its own design: the drill on the map opens it.

## Check yourself

:::check[Why does the refill and take run as one script on the store?]
If the code reads the bucket, computes the refill, and writes it back in three calls, two concurrent requests both see the same last token and both take it. The script runs on the store's own thread, so nothing happens between the read and the write.
:::
