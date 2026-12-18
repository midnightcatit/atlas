---
tier: working
domain: distributed systems
related: [idempotent, idempotency key, timeout, circuit breaker]
last_reviewed: 2026-12-18
---

Trying a failed call again, usually after a growing, jittered delay, with a cap so retries do not become the outage.

## In plain terms

:::plain[In plain terms]
A retry is a second attempt at an operation that failed. Distributed systems use retries because many failures are brief: a lost packet, a restarting server, a moment of overload. But a naive retry makes things worse under stress, so a good retry waits a growing amount of time between attempts, adds random jitter so clients do not retry in lockstep, and gives up after a cap.
:::

## A concrete example

A client calls a service that is briefly overloaded. On the first timeout it waits a random 100 to 200 milliseconds and tries again; next it waits 200 to 400, then 400 to 800, capped at about 5 seconds and five attempts. The jitter spreads many clients so they do not hit the recovering server at the same instant. A retried write must be safe to repeat, so it is idempotent or carries an [[idempotency key]].

## Where you meet it

You meet retries in every network client library: [[gRPC]] and [[HTTP]] retry policies, the AWS SDK's [[exponential backoff|exponential backoff]], and database drivers. Service meshes such as Envoy and Istio can retry for you at the proxy. A retry storm, where every service retries and multiplies load, is a common reason an outage gets worse.

## Related terms

- [[idempotent]]
- [[idempotency key]]
- [[timeout]]
- [[circuit breaker]]

## Used in

No module or design uses this term yet.
