---
title: How a load balancer works
last_reviewed: 2026-12-16
references:
  - NGINX load balancing documentation, nginx.org
  - AWS Elastic Load Balancing documentation, docs.aws.amazon.com
  - Alex Xu, System Design Interview, 2020
---

A [[load balancer]] sits in front of a pool of servers and sends each new connection to one of them. It spreads traffic so no single server is a bottleneck, and it health-checks the pool so a failed server is taken out of rotation.

:::plain[In plain terms]
A load balancer is a receptionist for your servers. Each visitor is sent to one of many machines, so no machine has to do all the work, and a machine that breaks is quietly skipped.
:::

## Requirements

### Above the line

- Distribute connections across a pool.
- Add capacity by adding servers.
- Stop sending to a failed server.

### Below the line

- Choose a backend by a policy.
- Health-check the real dependency.
- Survive the balancer's own failure.

## Core entities

- **Backend:** one server in the pool.
- **Pool:** the set of healthy backends.
- **Health check:** the probe that decides up or down.
- **Policy:** the rule that picks a backend.
- **Sticky session:** a client pinned to one backend.

## API

The client speaks the normal protocol; the balancer is transparent. It also exposes its own health state.

```text
GET /healthz      # the balancer's liveness
GET :443/         # forwarded to a backend by policy
```

## High-level design

1. A client opens a connection to the balancer.
2. The balancer picks a backend by its policy.
3. It forwards the request and streams the response back.
4. In parallel it probes each backend for health.
5. A backend that fails a probe leaves the pool until it recovers.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The pool and the health check are the design. A shallow check, is the port open, says yes to a server whose database is down, so probe the real dependency and read its answer, not just its [[status code]]. Layer 4 forwards packets by address and port; layer 7 reads the request and can route by path or host and retry an idempotent call. The balancer is itself a node, so run it in more than one place or use managed DNS that fails over, and drain a backend before you remove it so in-flight requests finish.

## Check yourself

:::check[Why is a shallow health check, is the port open, not enough?]
It says yes to a server whose database is down, so traffic keeps reaching a dead backend. The check must probe the real dependency and read its answer, not just its status, and a backend is drained before it is removed.
:::
