---
title: How a load balancer works
last_reviewed: 2026-12-16
references:
  - NGINX load balancing documentation, nginx.org
  - AWS Elastic Load Balancing documentation, docs.aws.amazon.com
  - Alex Xu, System Design Interview, 2020
---

A [[load balancer]] sits in front of a pool of servers and sends each new connection to one of them. It spreads traffic so no single server is a bottleneck, and it health-checks the pool so a failed server is taken out of rotation.

:::hurry[In a hurry]
A [[load balancer]] sits in front of a pool of servers and sends each new connection to one of them, so no single server is a bottleneck and traffic spreads as servers are added. It health-checks the pool and stops sending to a server that fails, and it picks a backend by a policy: round robin, least connections, or a hash of the client so a session sticks. A layer 4 balancer forwards packets by address and port and is fast and blind; a layer 7 balancer reads the request and can route by path or host. The failure that bites is a shallow health check, one that only tests that the port is open, so the balancer keeps routing to a server whose database is dead and every request it gets fails. The other failures are the balancer itself becoming the single point of failure, and connection reuse that hides a bad node. The trade-off is that sticky sessions cost a clean failover.
:::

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


:::beginner[Like I'm new]
A load balancer is the front desk for a group of servers. Instead of every visitor going to one server, the desk sends each new visitor to whichever server can take them, so the work is shared and the group can grow by adding servers.

Two jobs make it more than a simple splitter. First, it keeps an eye on the servers and stops sending work to one that has stopped responding, so a broken server is quietly taken out of rotation. Second, it chooses which server to use by a rule: take turns, or prefer the server with the fewest current jobs, or keep the same visitor on the same server so their session stays put. It can also work at two levels: one that only looks at the address and port and just forwards the traffic, which is fast, and one that reads the actual request and can send it based on the path or the site name.

The thing that catches people out is a weak health check. If the desk only checks that a server's door is open, it keeps sending work to a server whose database has failed, and every request it gets breaks. The check has to test the thing the server actually needs. And the desk itself must not be a single point of failure, so it is run in more than one place. Think of a supermarket opening more tills as the queue grows and closing a till that jams, while the manager makes sure there is always more than one entrance. The one idea to carry: spread the load, watch the servers with a real check, and never let the desk be the only one.
:::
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
