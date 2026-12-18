---
tier: working
domain: software engineering
kind: pattern
related: [blue-green, feature flag, rolling deploy, deploy]
last_reviewed: 2026-12-18
---

A deploy that sends a small slice of real traffic to the new version first, watches it, and widens only if it looks healthy.

## In plain terms

:::plain[In plain terms]
A canary release lets a small share of real users reach the new version while everyone else stays on the old one. You watch the new version with real traffic, and if the error rate or latency stays normal you widen the share step by step until it serves everyone. If something is wrong, you pull the small share back and almost no one was affected. The name comes from the canary in a coal mine.
:::

## A concrete example

Send 1 percent of traffic to the new version for ten minutes. On a service handling a million requests a minute that is ten thousand requests, enough to notice a one percent rise in errors. If the dashboards hold, step to 5 percent, then 25, then 100. If the new version breaks, only that 1 percent felt it, and rolling back is sending the share to zero, which takes effect in seconds rather than a redeploy.

## Where you meet it

You meet canaries in progressive delivery tools like Argo Rollouts and Flagger, in a service mesh or ingress that can weight traffic between two backends, and behind a [[feature flag]] that gates the new path for a chosen share of users. It pairs naturally with good metrics: a canary without a signal to watch is just a slow deploy. It is the gradual cousin of [[blue-green]], which flips everything at once.

## Related terms

- [[blue-green]]
- [[feature flag]]
- [[rolling deploy]]
- [[deploy]]

## Used in

- [Canary and blue-green deployment](/design/canary-deployment)
- [47 Operating a service](/software/operating-a-service)
