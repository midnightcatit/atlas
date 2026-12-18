---
title: Canary and blue-green deployment
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Google, "Site Reliability Engineering", O'Reilly, 2016
  - Martin Fowler, "BlueGreenDeployment", martinfowler.com/bliki
  - Kubernetes documentation, "Deployments"
---

A canary sends a small slice of traffic to a new version first; [[blue-green]] runs two full stacks and flips between them. Both limit the [[blast radius]] of a bad build and make rollback a traffic shift rather than a redeploy.

:::plain[In plain terms]
In plain terms, a [[canary]] sends a small slice of traffic to a new version first, and [[blue-green]] runs two full stacks and flips between them.
:::

## Requirements

- Release a new version to a small slice of traffic first.
- Compare the new version against the old on the same slice.
- Roll back fast when the new version is bad.

## Core entities

- **Canary:** the small slice of traffic on the new version.
- **Baseline:** the old version running alongside.
- **Blue and green:** two full stacks, one live and one idle.
- **Rollback:** the shift back to the known-good version.

## High-level design

A canary sends a few percent of traffic to the new version, compares error rates and latency against the old, and widens the slice when it is healthy. Blue-green keeps two full stacks and flips the router, which can send all traffic to the new stack at once, so its rollback is instant but it does not prove the version on a small slice first.

A canary is the one that validates on a slice; blue-green is the one that makes the switch and the rollback fast.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Watching only the average is the trap: a regression that hits one region or one user type hides in the mix, and the canary looks healthy. Compare the new version against the old on the same slice, and automate the rollback so it does not wait on a human.

Keep the new version's data changes backward compatible, or a rollback leaves the old code reading data it does not understand.

## Check yourself

:::check[Why is watching only the average the wrong way to judge a canary?]
A regression that hits one region or user type hides in the mix and the canary looks healthy. Compare the new version against the old on the same slice, automate the rollback, and keep the data changes backward compatible so a rollback is safe.
:::
