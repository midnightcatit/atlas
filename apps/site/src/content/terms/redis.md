---
tier: working
domain: data
platform: Redis
related: [distributed cache, key-value store, caching strategy, cache invalidation]
last_reviewed: 2026-12-18
---

An in-memory [[key-value store]], used as a cache, a session store, or a fast queue. A process with a [[hash table]] and a single-threaded loop.

## In plain terms

:::plain[In plain terms]
[[Redis]] keeps all its data in memory and is built around simple operations on keys: get a value, set one, increment a counter, push to a list, add to a sorted set. Because the data is in memory and the core loop is single-threaded, an operation takes microseconds. It is used less as a database of record and more as the fast layer beside one: a cache, a session store or a queue.
:::

## A concrete example

A web app stores each user's session under a key like session:8f2a as a Redis hash. A request reads it in tens of microseconds instead of a database round trip of a few milliseconds. A leaderboard uses a sorted set, where ZADD updates a score and ZRANGE returns the top 100 in order. A [[rate limiter]] uses INCR on a per-minute key with an expiry to count requests cheaply.

## Where you meet it

You meet Redis in almost every high-traffic web stack: as the cache behind a database, the session store behind a [[load balancer]], and the queue behind a job worker. It runs as a standalone server or as a [[managed service]] such as ElastiCache or Memorystore. Its data is bounded by RAM, so it usually holds what can be rebuilt from the source of truth.

## Related terms

- [[distributed cache]]
- [[key-value store]]
- [[caching strategy]]
- [[cache invalidation]]

## Used in

- [Design a flash sale](/design/flash-sale)
- [Design a leaderboard](/design/leaderboard)
- [Design a URL shortener](/design/url-shortener)
- [AI: a prompt to a token: Api gateway](/journeys/inference/api-gateway)
- [B2B SaaS: a click in a web app](/journeys/saas)
- [B2B SaaS: a click in a web app: App server](/journeys/saas/app-server)
- [B2B SaaS: a click in a web app: Auth service](/journeys/saas/auth-service)
- [Build a URL shortener](/build/url-shortener)
