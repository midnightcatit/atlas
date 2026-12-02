---
title: Design a rate limiter
last_reviewed: 2026-12-01
references:
  - Stripe Engineering, "Scaling your API with rate limiters", 2017
  - IETF, RFC 6585, Additional HTTP Status Codes, 2012
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy, Site Reliability Engineering, O'Reilly, 2016
---

A rate limiter is the smallest distributed system that still has every hard part in it. The idea is one sentence: hold a caller to a budget over a window. The difficulty is that the counter has to be shared across every server that might see the caller, the servers do not agree on the time, and the check sits on the request path where a network hop to a shared store is the one cost you cannot hide.

:::plain[In plain terms]
A rate limiter answers one question for every request: has this caller already used up their allowance for now? The allowance is a number of requests per unit of time. The server keeps a small running total per caller and refuses the request when the total is spent. The wrinkle is that you run many servers, and the total has to be one number, not one per server, or a caller with a hundred servers gets a hundred times the allowance. So the count lives in one place everyone can reach, and that one place becomes the thing to design around.
:::

## Requirements

Functional:

- Limit each caller to a budget of requests per time window, keyed by something that means a caller: an API key, a user id, or an account.
- Enforce the limit across the whole fleet, not per server, so adding servers does not add allowance.
- Return a clear refusal with a hint of when to retry, and headers that show the remaining budget.
- Allow different limits per route or tier: a free account gets less than a paid one, and a login endpoint gets less than a read.
- Support a burst allowance, so a client that has been quiet can spend a small burst without being refused.

Non-functional:

- Add little latency. The check is on every request, so a few milliseconds is already too much. The target is a fraction of a millisecond.
- Be accurate enough, not exact. A limiter that lets a few percent over is fine. A limiter that lets a caller through the wall is not.
- Fail open. If the shared store is down, let traffic through. A limiter that takes the API down with the store is worse than the abuse it prevents.
- Be observable. Expose how often the limit fires, because a limit that never fires may be set too high and a limit that always fires is an outage of its own.

Scale, as a worked example (all illustrative, to make the arithmetic concrete): 50 million monthly callers, a peak of 2 million requests per second across the fleet, a default budget of 1000 requests per minute per key, and a few hundred thousand distinct keys active in any minute. The write rate to the shared counter is then the request rate, 2 million per second at peak, which is the number that decides the store.

## The API

The limiter is rarely its own service with a public face. It is a middleware step inside the [[api gateway]] or the application, and its contract is mostly the headers and the refusal.

```http
GET /v1/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer <token>
```

A request that is allowed passes through, with a few headers added to the response:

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
X-RateLimit-Reset: 1733212860
```

The `429` status code is the one to use, and `Retry-After` is the header a client should honour. Both are defined in RFC 6585. The `X-RateLimit-*` headers are a widely used convention rather than a standard, so treat their exact names as a choice you document.

For a limiter you also expose a small internal control surface:

- `PUT /limits/{key}` sets a budget, so an operator can raise one account without a deploy.
- `GET /limits/{key}` reads the current budget and the window state, which is what a support engineer asks for.

## The data model

The state is tiny and that is the point. For one caller and one window you need two numbers: how many tokens are left, and when the bucket was last refilled.

```
key:    rl:{scope}:{identity}:{route}
value:  { tokens: 412.0, updated_at: 1733212798.4 }
ttl:    the window plus a grace period, so idle keys fall away on their own
```

The key is the whole design. `scope` is the kind of limit (`api`, `login`, `upload`). `identity` is the caller, such as the account id or the API key. `route` lets one account have a different budget per endpoint. Hashing the identity into the key keeps the store from growing without bound as callers come and go, and the time to live means a caller who never returns costs nothing after their window passes.

The store is a [[redis]] instance or a small Redis cluster, because the operation is a read-modify-write of a few bytes at very high rate, and Redis serves that from memory in one thread with no disk in the path. A relational row would work at low rate and would fall over at two million writes a second. The cost is that Redis is a single point of coordination, which is the next section.

The algorithm is a [[token bucket]]. The bucket holds up to `capacity` tokens and refills at `rate` tokens per second. Each request takes one token. A full bucket allows a burst; an empty bucket refuses. The two numbers above are exactly the bucket state.

## The high-level design

The limiter sits in the request path, in front of the handler.

:::figure[http-request-path]

The flow of one request:

1. The request reaches the gateway and is authenticated, so the identity is known.
2. The gateway builds the limit key from scope, identity, and route.
3. It runs the token bucket check against Redis, atomically.
4. If a token was available, the request proceeds to the service and the response carries the remaining count.
5. If not, the gateway returns `429` with `Retry-After` and never calls the service.

The refill and the take have to be one atomic step. If the code reads the bucket, computes the refill, and writes it back in three calls, two concurrent requests both see the same last token and both take it. The fix is a small Lua script that Redis runs on its own thread, so the read, the refill, and the decrement happen with nothing in between.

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

The `updated_at` is stored rather than derived, because the refill is computed from the gap between the last update and now, and that gap is the only clock the bucket needs. It is a duration, not a timestamp, which is the trick that makes the next section work.

## Scaling and the hard part

The hard part is the shared counter, and the two things that make it hard are the clock and the hot key.

**The clock is not shared.** A fleet of servers does not agree on the time. Two servers' [[wall clock|wall clocks]] can differ by seconds, and a server whose clock jumps forward would refill every bucket at once while one that jumps back would freeze every bucket. The token bucket sidesteps this by never trusting an absolute time. It only needs the elapsed time between the last update and now, and it takes `now` from a [[monotonic clock]] on the server that is making the call. Even that is imperfect across servers, so a small skew is tolerated, which is fine because the limit is approximate anyway. A [[sliding window]] counter, which counts requests in the last N seconds by timestamp, is more sensitive to clock skew and is the reason the token bucket is the safer default.

**The hot key.** The counter for one caller is one key, and if that caller is a large customer sending most of the traffic, every request hits the same Redis shard and one core. Redis shards by key with [[consistent hashing]], so the traffic spreads across keys, but not across one key. When a single key is the bottleneck, the fixes are to give the biggest callers their own shard by prefixing the key with a bucket index and summing the parts, or to enforce the limit locally and reconcile periodically, which trades exactness for throughput. Start with the simple shared key and only split the hot one when the metrics say a single shard is saturating.

**Cost per request.** The Redis call is a network round trip, a fraction of a millisecond inside a data centre, and it is on the critical path. The way to keep it cheap is to keep the script small, to keep a persistent connection to Redis rather than reconnecting, and to place the limiter in the same region as the store. For the endpoints where even that is too much, a two-tier scheme works: a local in-process bucket per server that catches most bursts instantly, backed by the shared bucket that holds the true total.

## Failure modes

- **The store is down.** The bucket cannot be checked, so the limiter fails open and lets the request through. Losing the limit for the duration of an outage is a smaller harm than refusing every request. Log it, because a long fail-open window is an abuse window.
- **A thundering herd on expiry.** If many buckets share a window boundary and all refill at once, the store sees a spike. The token bucket refills continuously rather than at a boundary, which spreads the load and avoids the spike that a fixed window has.
- **A clock jump.** A server whose clock steps could refill or freeze a bucket. The monotonic elapsed-time design above means a step does not change the duration the bucket sees, so a step is mostly harmless.
- **The limiter itself becomes the outage.** A limiter that is strict on its own failure, or that adds a slow synchronous call to every request, turns a small dependency into a site-wide problem. Fail open, keep the call short, and have a kill switch that turns the limit off entirely.
- **A limit set too low.** A new limit that is wrong refuses real users. Roll a new limit out in a shadow mode first, counting what would have been refused without refusing, and only enforce it once the number looks right.

## Trade-offs

The token bucket trades exactness for memory and for smoothness. A [[sliding window]] log, which stores the timestamp of every request in the window, is exact but stores one entry per request and grows with the limit, which is why it is used for small, sensitive limits and not for high-volume ones. A fixed window counter is the cheapest, one integer per key per window, and it has the boundary flaw: a caller can send the full allowance at the end of one window and again at the start of the next, doubling the rate across the seam. The token bucket smooths that seam by refilling continuously, at the cost of a float per key and a small amount of arithmetic per check.

The alternative I did not pick is to enforce the limit locally on each server with no shared store. That removes the network hop and the single point of failure, and it means the effective limit is the per-server limit times the number of servers, which changes every time you scale. It is a reasonable choice when the limit is a safety valve rather than a contract, and the wrong one when a caller is paying for a precise quota.

## Where this leads

The rate limiter is module 38, Distributed systems, for the shared counter, its consistency, and the hot key that hashing does not spread; and module 40, Web, APIs, and protocols, for the `429`, the `Retry-After`, and the idempotency habits that let a client retry a refusal safely.
