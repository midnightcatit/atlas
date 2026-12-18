---
tier: working
domain: cloud
kind: mechanism
related: [virtual machine, container, virtualization, orchestration]
last_reviewed: 2026-12-18
---

The layer that runs several virtual machines on one physical machine and keeps them apart.

## In plain terms

:::plain[In plain terms]
A [[hypervisor]] runs several virtual machines on one physical machine and keeps them separate. It gives each [[virtual machine]] a share of the processor, a slice of memory, and pretend versions of the devices, so a guest operating system believes it has a machine to itself. One guest cannot see another's memory or files, which is what makes many tenants on one box safe.
:::

## A concrete example

A server might host thirty virtual machines, and the hypervisor schedules their virtual processors the way an operating system schedules threads. It maps each guest's memory onto real memory and intercepts the instructions that would otherwise let a guest take over the machine. A machine running directly on the hardware, like VMware ESXi or KVM, is called type one; one running as an app on a host, like VirtualBox, is type two.

## Where you meet it

You meet the hypervisor under every virtual machine in the cloud: it is the layer the provider runs so your instance is isolated from the next customer's. VMware, KVM and Xen are the common ones, and a cloud's compute service is built on top. A [[container]] sidesteps it by sharing the host's kernel instead of running a guest, which is lighter but isolates less strongly than a hypervisor does.

## Related terms

- [[virtual machine]]
- [[container]]
- [[virtualization]]
- [[orchestration]]

## Used in

- [48 The cloud model](/cloud/cloud-model)
- [49 Compute](/cloud/cloud-compute)
