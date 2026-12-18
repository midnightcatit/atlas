---
tier: working
domain: cloud
kind: concept
related: [region, fault domain, failover, durability]
last_reviewed: 2026-12-18
---

A separate group of buildings inside a region, with its own power and network, that a provider treats as one failure domain.

## In plain terms

:::plain[In plain terms]
A zone is a self-contained group of data-centre buildings inside a region, with independent power, cooling and network links. A provider runs several of them near each other so that losing one, to a flood, a power cut or a bad cable, leaves the others working. You spread copies of a service across two or three zones so a single failure does not take it down.
:::

## A concrete example

The us-east-1 region holds several zones, often named with letters such as a, b and c. A database replica in each of three zones survives the loss of any one of them, because the remaining two still hold a majority. A request that stays inside a zone takes about a tenth of a millisecond, while a call that crosses to another zone in the same region costs about 1 to 2 milliseconds, which is why an app keeps its chatty calls close and its failover copies far.

## Where you meet it

You meet an [[availability zone]] in AWS, Azure and Google Cloud, where every region is split the same way. Managed databases offer multi-zone replicas, load balancers spread across zones, and a [[service mesh]] keeps its copies in separate ones. The zone is smaller than a [[region]] and larger than a single machine, and picking how many to use is the first decision in making a system survive a data centre going dark.

## Related terms

- [[region]]
- [[fault domain]]
- [[failover]]
- [[durability]]

## Used in

- [48 The cloud model](/cloud/cloud-model)
- [56 Reliability and disaster recovery](/cloud/reliability-and-dr)
