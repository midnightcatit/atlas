---
tier: working
domain: distributed systems
kind: pattern
related: [retry, timeout, load shedding, backpressure]
last_reviewed: 2026-12-18
---

A guard that stops calling a failing dependency for a while, so the caller does not waste time and the dependency can recover.

## In plain terms

:::plain[In plain terms]
A circuit breaker watches the calls to a dependency and trips when too many fail. While it is tripped, every call is answered straight from a fallback instead of waiting on a service that is not responding. After a cool-down it lets a few test calls through, and if they succeed it closes again. It protects both sides: the caller stops burning time, and the struggling service is not flooded while it recovers.
:::

## A concrete example

A rule might trip the breaker when half of the last twenty calls fail, hold it open for thirty seconds, then allow three test calls through. While it is open, a call returns a cached value or a default in under a millisecond instead of waiting the full five-second timeout for a service that is down. If the test calls succeed, the breaker closes and normal traffic resumes, all without a person intervening.

## Where you meet it

You meet circuit breakers in libraries like Hystrix and resilience4j, in service meshes such as Envoy and Istio, and in the client code of most large distributed systems. It is one tool among several for surviving a sick dependency, next to a [[timeout]] that caps each call, a [[retry]] that tries again, and [[load shedding]] that refuses work when the service itself is the one under strain.

## Related terms

- [[retry]]
- [[timeout]]
- [[load shedding]]
- [[backpressure]]

## Used in

- [Circuit breaker](/design/circuit-breaker)
- [Design an AI chatbot](/design/ai-chatbot)
