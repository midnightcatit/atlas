---
tier: working
domain: distributed systems
related: [backpressure, rate limit, timeout, circuit breaker]
last_reviewed: 2026-12-18
---

Rejecting some requests early and cheaply when a system is saturated, so the rest can be served instead of everything failing slowly.

## In plain terms

:::plain[In plain terms]
[[Load shedding]] means refusing some requests early and cheaply when a system is full, so the rest can be served instead of everything failing slowly together. Admitting every request under overload makes all of them queue and all of them time out; admitting a fraction keeps the ones that get in fast. The choice is which requests to drop and how to drop them quickly.
:::

## A concrete example

A server near its limit answers a fraction of requests with an immediate "503, try again" in under a millisecond, rather than letting them sit in a queue for seconds. Dropping even ten percent of the load can pull the 99th percentile from several seconds back to a few tens of milliseconds, because the requests that are admitted no longer wait behind a wall of work. The usual rule is to shed the least valuable work first, and to shed at the edge, before the request costs anything.

## Where you meet it

You meet load shedding in cloud gateways, in Envoy and Nginx under an overload setting, and in the runtime that tunes how much a service will accept. It works with [[backpressure]], which slows a producer, and with a [[rate limit]], which caps a client, to keep a system inside the load it can actually serve. The goal is graceful degradation: under stress the service does less, but the work it accepts it does well, rather than dragging every caller down.

## Related terms

- [[backpressure]]
- [[rate limit]]
- [[timeout]]
- [[circuit breaker]]

## Used in

- [Load shedding](/design/load-shedding)
- [59 The trade-offs](/mental-model/the-tradeoffs)
- [73 Shedding and tuning](/runtime/shedding-and-tuning)
