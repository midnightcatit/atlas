---
title: How an API gateway works
last_reviewed: 2026-12-16
references:
  - Kong documentation, docs.konghq.com
  - AWS API Gateway documentation, docs.aws.amazon.com
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

An [[API gateway]] is the single entry point in front of a set of services. A request arrives, the gateway decides which service handles it, checks that the caller is allowed, and forwards it. Every service behind it can then assume the token was checked and the route decided.

:::hurry[In a hurry]
An API gateway is the single entry point in front of a set of services. Every request arrives there, and the gateway decides which service handles it, checks that the caller is allowed, and forwards it, so each service behind it can assume the token was already verified and the route was decided. It centralizes the concerns a service would otherwise repeat: [[TLS]] termination, [[authentication]], rate limiting and quota, and request validation. It stays stateless and scales by adding instances, because every request crosses it and it holds no session. Two things must be right. Every call needs a deadline shorter than the client waits and a trace id that follows it, so a slow service has an owner. A retry is safe only on an idempotent call, because retrying a payment that already went through charges it twice. The gateway is also the natural place for a canary and for enforcing a quota before any work starts. The trade-off is that the gateway is a shared bottleneck, so it must hold no state and pass through quickly.
:::

:::plain[In plain terms]
One door in front of many services. The gateway reads each request, works out which service should handle it, checks the caller is allowed, and passes it on, so no service repeats that work.
:::

## Requirements

### Above the line

- Route a request to the right service.
- Authenticate and authorize the caller.
- Enforce quota and rate limits.

### Below the line

- Terminate [[TLS]] and validate requests.
- Compose several services into one response.
- Roll out a new version to a slice of traffic.

## Core entities

- **Route:** a rule from path or host to a service.
- **Token:** the credential the gateway verifies.
- **Quota:** the caller's allowance.
- **Upstream:** a backend service behind the gateway.
- **Policy:** a cross-cutting rule, like a timeout.

## API

The client calls one public URL. The gateway maps it to a service internally, so the client never learns the internal topology.

```text
POST /v1/orders      -> orders-service
GET  /v1/users/42    -> users-service
Authorization: Bearer <token>
```

## High-level design


:::beginner[Like I'm new]
An API gateway is one front door for many services. A client makes one call to a public address, and the gateway works out which service should handle it, checks the caller is allowed, and passes the request on. The services behind it never repeat that checking, because it already happened at the door.

Why put a door in front instead of letting clients call services directly? Because the same jobs show up in every service: confirming who the caller is, limiting how often they call, ending the connection, and checking the request is well formed. Doing those once, in one place, keeps each service small and keeps the rules consistent. The gateway also hides the shape of the system, so the client learns one address and not the whole layout.

Two details make it safe in practice. Every call gets a deadline shorter than the time the client is willing to wait, plus a tag that stays with it, so when something is slow there is a record to follow. And a request is only sent again when sending it again is harmless; resending a payment that already went through would charge the customer twice, so only a safe call is retried.

Think of the front desk of an office building. Visitors sign in once at the desk, the desk sends them to the right floor, and the staff upstairs do not each check credentials at their own doors. The one idea to carry: check and route once, keep the door fast and stateless, and be careful with retries.
:::
1. The client sends an HTTPS request to the gateway.
2. The gateway terminates TLS and verifies the token.
3. It matches a route and picks the upstream service.
4. It forwards the request with a trace id and a deadline.
5. It streams the response back, and retries only a safe call.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Centralize the crossing concerns so no service repeats them, but keep the gateway stateless and horizontally scalable, because every request crosses it. Give every call a timeout shorter than the client's and a trace id, so a slow service has an owner and a story. Retry only an idempotent call, or the gateway charges a payment twice. The gateway is also the natural place to run a canary, sending a small slice of traffic to a new version, and to enforce a quota before any work is done.

## Check yourself

:::check[Why does the gateway retry only an idempotent call?]
Retrying a non-idempotent call, like a payment, can charge it twice. Only a call that is safe to repeat is retried, so the retry does not duplicate the effect, and every call still gets a timeout shorter than the client's.
:::
