---
tier: working
domain: software engineering
kind: mechanism
related: [canary, deploy, blue-green, artifact]
last_reviewed: 2026-12-18
---

A switch that turns behavior on or off without a deploy, so shipping code and releasing it are separate steps.

## In plain terms

:::plain[In plain terms]
A switch in the running system turns a piece of behavior on or off without a new deploy. Code can ship dark and be turned on later, for everyone, for a percentage, or for named users. Because the switch lives in configuration rather than in a new build, releasing a feature becomes a decision someone makes, not a code push someone waits for.
:::

## A concrete example

A new checkout path ships behind a [[feature flag]] set to zero percent. The team flips it to five percent for a day, watches errors and conversion, then widens to a hundred. If the new path misbehaves, the switch goes to zero in seconds, faster than any redeploy and without a new build. The same switch can act as a [[kill switch]] for a risky change months after it launched, so a bad interaction can be turned off without touching code.

## Where you meet it

You meet feature flags in services like LaunchDarkly and Unleash, in home-grown config tables, and in any pipeline that separates shipping code from releasing behavior. They pair with a [[canary]] that rolls a change out by traffic share, and they let a [[blue-green]] switch be tested per user rather than all at once. The discipline they need is housekeeping: a flag left on after a decision is a branch that never goes away, so old flags should be removed.

## Related terms

- [[canary]]
- [[deploy]]
- [[blue-green]]
- [[artifact]]

## Used in

- [47 Operating a service](/software/operating-a-service)
- [55 Observability and operations](/cloud/observability-and-ops)
