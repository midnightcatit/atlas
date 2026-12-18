---
title: How an API gateway works
last_reviewed: 2026-12-16
references:
  - Kong documentation, docs.konghq.com
  - AWS API Gateway documentation, docs.aws.amazon.com
  - Chris Richardson, Microservices Patterns, Manning, 2018
---

An [[API gateway]] is the single entry point in front of a set of services. A request arrives, the gateway decides which service handles it, checks that the caller is allowed, and forwards it. Every service behind it can then assume the token was checked and the route decided.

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
