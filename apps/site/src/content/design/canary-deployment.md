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

:::hurry[In a hurry]
A canary sends a small slice of traffic to a new version first and compares it against the old on that same slice; [[blue-green]] runs two full stacks and flips the router between them. Both limit the blast radius of a bad build and make rollback a traffic shift rather than a slow redeploy. A canary proves the new version on real traffic before the rollout widens, while blue-green switches everything at once and pays for that with an instant, clean rollback. The failure that bites is watching only the average: a regression that hits one region or one user type hides in the mix and the canary looks healthy, so the new version is compared against the old on the same slice and the rollback is automated. The trade-off is a constraint people forget. The new version must keep its data changes backward compatible, or a rollback leaves the old code reading data it cannot understand. Release and deploy are often separated with a [[feature flag]], so the two can be controlled apart.
:::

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


:::beginner[Like I'm new]
Shipping a new version of software to everyone at once is risky: if it is bad, every user feels it at the same moment, and the only way back is a slow redeploy while the site is broken. Two habits make that safer. One sends the new version to a small slice of traffic first, watches it against the old version on that same slice, and widens the slice only when it looks healthy. The other runs two complete copies of the system side by side and switches the traffic from the old to the new, so going back is just a switch.

The first habit catches a bad build on a few users instead of all of them. The second makes the escape fast. Watching carefully is what makes the first one mean anything: if you only look at the overall average, a problem that hurts one region or one kind of user is averaged away, and the new version looks fine when it is not.

There is a catch with the second habit. If the new version changed the shape of the stored data, then switching back leaves the old version reading data it does not understand, so the changes have to stay compatible for a rollback to be safe. Think of a restaurant trying a new recipe by serving it to one table before putting it on the whole menu, with the old dish still ready to serve if the new one fails. The one idea to carry: let a few users test it, watch the right signal, and keep the way back open.
:::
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

:::quiz[What does a canary deployment do?]
+ Sends a small share of traffic to the new version and compares it against the old on the same slice
- Sends all traffic to the new version at once
- Runs the new version only in tests
! A canary limits the blast radius: a small share sees the new version, and a slice-by-slice comparison catches a regression the average hides.
:::
