---
tier: working
domain: distributed systems
kind: service
related: [orchestration, container, autoscaling, virtual machine]
last_reviewed: 2026-12-18
---

A cluster scheduler that places jobs across a fleet of machines, shares each machine between jobs, and enforces a quota between teams.

## In plain terms

:::plain[In plain terms]
Borg is the scheduler that Google built to run its work across a fleet of data-centre machines. A job asks for resources, and Borg finds room, packs jobs onto the same machines to keep them busy, restarts the ones that fail, and keeps each team within its share of the fleet. Instead of one program per machine, a whole cluster is treated as one pool to fill.
:::

## A concrete example

A cell might hold ten thousand machines. A task asks for two cores and four gigabytes, and Borg looks for a machine with the room, packs it in beside other work, and starts it. If a higher-priority job later needs that space, Borg can stop the low-priority task and place it elsewhere. Teams get a quota, so one team's burst cannot starve another, and failed tasks are restarted on a healthy machine without a person involved.

## Where you meet it

You meet Borg's ideas at Google, where almost everything runs on it, and everywhere Kubernetes is used, since Kubernetes is its open descendant. Other cluster schedulers, like Mesos, share the shape. The pattern is central to cloud compute: treat a fleet as a pool, place and restart work automatically, and enforce fairness, which is what turns a rack of machines into a service platform.

## Related terms

- [[orchestration]]
- [[container]]
- [[autoscaling]]
- [[virtual machine]]

## Used in

- [49 Compute](/cloud/cloud-compute)
- [76 The stack underneath](/runtime/the-stack-clusters-monitoring-and-storage)
