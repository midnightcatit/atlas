---
tier: working
domain: cloud
kind: mechanism
related: [container image, virtual machine, orchestration, hypervisor]
last_reviewed: 2026-12-18
---

A packaged app and its dependencies that run on a shared host kernel, started in a second or two.

## In plain terms

:::plain[In plain terms]
A container packs an app and everything it needs to run, then shares the host machine's operating system kernel instead of carrying its own. That is what makes it start in a second or two: there is no kernel to boot. The kernel's own features keep one container's files and processes separate from the next, so many can share one machine as if each had it to itself.
:::

## A concrete example

A [[container image]] might be a few hundred megabytes, and starting one takes under a second, where a [[virtual machine]] takes tens of seconds because it boots a whole kernel. Because the kernel is shared, a single host can run hundreds of containers side by side, each a few tens of megabytes of memory when idle. The density and the fast start are why containers became the unit of deployment for most services.

## Where you meet it

You meet containers in Docker, containerd and every Kubernetes cluster, where a pod is one or more containers scheduled together. A managed compute service often runs your code in a container you never see. The container is lighter than a virtual machine because it shares the kernel, which is also its main limit: containers on one host share that kernel, so their isolation is weaker than a [[hypervisor]]'s.

## Related terms

- [[container image]]
- [[virtual machine]]
- [[orchestration]]
- [[hypervisor]]

## Used in

- [49 Compute](/cloud/cloud-compute)
