---
tier: working
domain: software engineering
kind: pattern
related: [canary, rolling deploy, deploy, immutable]
last_reviewed: 2026-12-18
---

A deploy that runs the old and new versions side by side and flips traffic at once, so a rollback is flipping back.

## In plain terms

:::plain[In plain terms]
Blue-green runs two full copies of a service, one live and one being replaced, and switches all traffic from the old to the new in a single step. The old copy stays up and ready, so if the new one misbehaves you point traffic back and you are done. There is no slow rollout and no half old, half new: the switch is the whole event.
:::

## A concrete example

A load balancer points every request at the blue version. A new green version is deployed alongside, smoke tested, and then the balancer is switched to green. If the error rate climbs, one more switch sends traffic back to blue in a couple of seconds, with no rebuild. The cost is that both versions run during the switch, so you pay for double the servers for a short while, and the database must work with both at once.

## Where you meet it

You meet blue-green behind load balancers, DNS records, and service meshes that can weight traffic between two backends. Kubernetes `Service` objects, an ingress rule, or a cloud traffic manager can all perform the flip. It is the blunt alternative to a [[canary]] release, which sends a small slice first, and it suits a change you want to be able to undo completely rather than one you want to widen gradually.

## Related terms

- [[canary]]
- [[rolling deploy]]
- [[deploy]]
- [[immutable]]

## Used in

- [Canary and blue-green deployment](/design/canary-deployment)
- [47 Operating a service](/software/operating-a-service)
