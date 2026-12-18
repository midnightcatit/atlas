---
tier: working
domain: cloud
kind: concept
related: [vpc, internet gateway, nat gateway, virtual machine]
last_reviewed: 2026-12-18
---

A slice of a private network pinned to one zone, marked public or private to decide whether the internet can reach it.

## In plain terms

:::plain[In plain terms]
A subnet is a range of addresses carved out of a larger private network, usually confined to one zone or data center. Machines in the same subnet reach each other directly; traffic between subnets is routed. A subnet is marked public or private: a public one has a route to the internet, while a private one does not, which is how you keep databases and internal services off the internet.
:::

## A concrete example

A cloud network has the range 10.0.0.0/16. It is split into 10.0.1.0/24 for the public subnet and 10.0.2.0/24 for the private one, each in one [[availability zone|availability zone]]. Web servers sit in the public subnet behind a [[load balancer]]; databases sit in the private subnet with no route to the internet. The two subnets are in the same virtual network, so the web tier reaches the database by its private address and the internet never does.

## Where you meet it

You meet subnets in every cloud: AWS subnets and route tables, Azure subnets in a virtual network, and Google Cloud subnets per region. On-premise networks use them too, in VLANs and routing. A subnet's public or private label is set entirely by its route table, which is the part people mix up.

## Related terms

- [[vpc]]
- [[internet gateway]]
- [[nat gateway]]
- [[virtual machine]]

## Used in

- [Cloud networking](/cloud/cloud-networking)
