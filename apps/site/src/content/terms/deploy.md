---
tier: working
domain: software engineering
kind: mechanism
related: [artifact, canary, blue-green, feature flag]
last_reviewed: 2026-12-18
---

Putting a built version of the software into the environment where it runs and serves traffic.

## In plain terms

:::plain[In plain terms]
Deploying is taking a built version and putting it where it runs for real: copying the finished files to the servers, starting the new process, and sending traffic to it. The build and the deploy are separate steps, so the same built version can be deployed many times. A good deploy is repeatable and can be undone, because one day it will need to be.
:::

## A concrete example

A pipeline builds a [[container image]], tags it with the commit hash, and pushes it to a registry. The deploy step pulls that exact image onto the servers and starts new copies, then shifts traffic over. A canary holds 1 percent of traffic on the new version while the rest stays on the old, and if the error rate rises the deploy is rolled back to the previous image, which was never thrown away, in seconds rather than minutes.

## Where you meet it

You meet deploys in every CI/CD pipeline and in the rollout controls of Kubernetes, where a new image rolls through the pods a few at a time. The strategy matters: a [[blue-green]] deploy flips all traffic at once, a [[canary]] widens gradually, and a [[feature flag]] lets the code ship dark and be turned on later without a redeploy. Whichever is used, the unit that moves is the [[artifact]], built once and promoted through the environments.

## Related terms

- [[artifact]]
- [[canary]]
- [[blue-green]]
- [[feature flag]]

## Used in

- [47 Operating a service](/software/operating-a-service)
- [42 Version control, builds, and dependencies](/software/version-control-and-builds)
