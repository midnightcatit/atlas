---
tier: working
domain: networking
related: [health check, round-robin, anycast, consistent hashing]
last_reviewed: 2026-12-18
---

A front door that spreads incoming requests across several servers and hides the ones that are down.

## In plain terms

:::plain[In plain terms]
A [[load balancer]] is a front door that spreads incoming requests across several servers. Clients talk to one address, and the balancer picks a backend for each request, checking which servers are healthy and quietly stopping sending to the ones that are not. It is how a service is served by many machines behind one name, and how a failed machine disappears without users noticing.
:::

## A concrete example

Three servers behind a balancer that rotates [[round-robin]] each receive a third of the traffic. A health check runs every five seconds, and when one server stops answering its share moves to the other two within moments, so the site stays up while the failed one is replaced. A simpler balancer works at the [[TCP]] layer and forwards bytes; a smarter one reads the [[HTTP]] request and can send `/images` to one pool and `/api` to another.

## Where you meet it

You meet load balancers in every cloud as a [[managed service]], in software like Nginx and HAProxy, in a [[service mesh]] between microservices, and behind a Kubernetes `Service`. A global one uses [[anycast]] so one address reaches the nearest data centre, and one that routes by key, such as a session id, uses [[consistent hashing]] so a given key always lands on the same backend. It is the first piece of infrastructure a service grows once one machine is not enough.

## Related terms

- [[health check]]
- [[round-robin]]
- [[anycast]]
- [[consistent hashing]]

## Used in

- [51 Cloud networking](/cloud/cloud-networking)
- [Build a URL shortener](/build/url-shortener)
- [Build an inference service](/build/inference-service)
