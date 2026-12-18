---
tier: working
domain: web
kind: concept
related: [token bucket, sliding window, rate limiter, header]
last_reviewed: 2026-12-18
---

A cap on how many requests a client may make in a window, usually answered with a 429 and a Retry-After.

## In plain terms

:::plain[In plain terms]
A [[rate limit]] is a ceiling on how many requests a client may send in a period, such as 100 requests a minute. It protects a service from being overwhelmed by one client and keeps capacity fair between users. When a client goes over the limit, the server refuses the extra requests, usually with the 429 [[status code]] and a Retry-After header saying when to try again.
:::

## A concrete example

GitHub's API allows 5,000 authenticated requests an hour. A script paging through results that hits the limit gets 429 replies with a Retry-After header and a reset time, and it must sleep and resume rather than hammer the endpoint. A well-behaved client reads the remaining-quota headers on every reply and slows itself down before it reaches the wall, which is cheaper than being blocked.

## Where you meet it

You meet rate limits on almost every public API: Google, Stripe, X and GitHub all publish limits and return 429 with headers. The implementation is usually a [[token bucket]] or a [[sliding window]], often in an [[API gateway]] such as Kong or Envoy. Cloud providers also rate-limit at the edge, before a request reaches your code.

## Related terms

- [[token bucket]]
- [[sliding window]]
- [[rate limiter]]
- [[header]]

## Used in

- [Design an AI chatbot](/design/ai-chatbot)
- [Rate limiting](/design/rate-limiting)
