---
title: The load balancer
last_reviewed: 2026-12-01
references:
  - Google, Site Reliability Engineering, on load balancing and health checks
  - AWS Elastic Load Balancing documentation
---

The [[load balancer]] is the front door. It is the first thing a request reaches inside your network, and its job is to turn one name into one of many servers, then to notice when a server is sick and stop sending it traffic. Everything the user experiences starts here.

:::plain[In plain terms]
You have ten copies of your app running. Something has to decide which copy handles this particular request, and it has to spread the load so no single copy falls over. That is a load balancer: a traffic cop that also watches for crashes.
:::

## The job

- Terminate [[tls]] so the certificate lives in one place, not in every app.
- Health-check the servers behind it, and remove the ones that fail.
- Spread requests across the healthy servers.
- Sometimes route by path or host, so `/api` and `/static` can go to different fleets.

## What it speaks

A load balancer is mostly invisible to your application, but it speaks a few things you should know:

| Layer | Protocol | What it balances on | Sees |
|-------|----------|---------------------|------|
| L4 | [[TCP]] or [[UDP]] | connection, by 5-tuple | no [[HTTP]], just bytes |
| L7 | HTTP or [[gRPC]] | request, by path and header | method, path, headers, cookies |

An L4 balancer is faster and simpler and cannot route by path. An L7 balancer can do content routing and sticky sessions, and it parses every request, which costs a little.

## The algorithms

- **Round robin.** Take turns. Simple, and fine when every request costs about the same.
- **Least connections.** Send to the server with the fewest in flight. Better when requests vary in cost.
- **[[Consistent hashing]].** Send the same key to the same server. Used to keep a cache warm or a session local, and the reason a balancer can matter to a cache hit rate.

## Health and failure

A health check is a small request the balancer makes on a timer: does `/healthz` answer 200? If it stops answering, the server is pulled out. The hard part is the gap between the failure and the check: for those seconds, requests still go to a dead server, and the client sees an error. This is why a fast health check and a fast retry at the client both matter.

The deeper failure is a **[[thundering herd]]**: a server restarts, every client retries at once, and the load spike takes down the rest. The fixes are jittered retries, circuit breakers, and slowing down.

## Where the time goes

A balancer adds a network hop, a TLS handshake on the first connection, and a small routing cost. The handshake dominates: a fresh TLS connection is a few round trips, which is why connection reuse (HTTP keep-alive) is worth more than any tuning inside the app. This is module 18 and module 19's territory, and it is the reason the first request to a service is slower than the rest.
