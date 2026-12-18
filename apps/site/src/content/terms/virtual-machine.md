---
tier: working
domain: cloud
kind: mechanism
related: [hypervisor, container, instance, virtualization]
last_reviewed: 2026-12-18
---

A software copy of a computer that runs its own operating system on shared hardware.

## In plain terms

:::plain[In plain terms]
A [[virtual machine]] is a complete computer, with its own CPU, memory and disk, simulated in software on a real machine. It runs its own operating system, unaware that other virtual machines share the hardware. A layer called the [[hypervisor]] divides the physical machine's resources between them and keeps them apart, so each behaves like a separate computer.
:::

## A concrete example

A physical server with 64 cores and 512 GB of RAM can host twenty virtual machines of 8 cores and 25 GB each. Each runs its own operating system, and one crashing cannot touch another because the hypervisor isolates them. Starting a virtual machine takes seconds to a minute because it must boot an operating system, the cost that containers avoid by sharing the host kernel.

## Where you meet it

You meet virtual machines as EC2 instances, Google Compute Engine VMs, and VMware or Hyper-V servers. Cloud providers sell them as the basic unit of compute, sized in cores and memory. They are still used under the hood for strong isolation, and containers often run inside them.

## Related terms

- [[hypervisor]]
- [[container]]
- [[instance]]
- [[virtualization]]

## Used in

- [The cloud model](/cloud/cloud-model)
- [Compute](/cloud/cloud-compute)
