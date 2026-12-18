---
tier: working
domain: cloud
related: [serverless, container, virtualization, availability zone]
last_reviewed: 2026-12-18
---

A piece of infrastructure someone else runs for you, reached over the network, priced by use.

## In plain terms

:::plain[In plain terms]
A [[managed service]] is a piece of infrastructure someone else runs for you. You reach it over the network and pay for what you use, and you never patch its servers, replace its disks, or take its backups, because the provider does. You trade some control and some money for the time and the expertise you do not have to spend operating it.
:::

## A concrete example

A managed [[relational database]] gives you a connection string and handles backups, patching, and failover to a standby in another [[availability zone]] when the primary dies. Running the same database yourself means choosing machines, tuning the disk, setting up replication, and being paged at night when it fills up. The managed version costs more per month and offers fewer knobs, and for most teams the trade is clearly worth it.

## Where you meet it

You meet managed services across every cloud: managed databases, queues, caches, and message brokers, each an API in front of infrastructure the provider operates. The same pattern appears in software-as-a-service, where the whole application is managed. It is the natural next step from [[serverless]], which manages even more of the stack, and both exist because operating infrastructure well is hard and most teams would rather pay for someone who does it all day.

## Related terms

- [[serverless]]
- [[container]]
- [[virtualization]]
- [[availability zone]]

## Used in

- [B2B SaaS: a click in a web app](/journeys/saas)
