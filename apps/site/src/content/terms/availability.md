---
tier: working
domain: cloud
kind: concept
related: [durability, sla, slo, failover]
last_reviewed: 2026-12-18
---

The chance a system can be reached and answers right now, which is a different promise from not losing the data.

## In plain terms

:::plain[In plain terms]
Availability is whether the system answers when you call it. It is not the same as durability, which is whether your data survives. A service can be reachable but quietly lose writes, and a backup can hold your data perfectly while the service that would serve it is down. Availability is usually quoted as a percentage of time, and each extra nine is roughly ten times harder to reach.
:::

## A concrete example

A target of 99.9 percent, the familiar "three nines", allows about 43 minutes of downtime a month. Four nines, 99.99 percent, allows about 4.4 minutes, and five nines about 26 seconds. The numbers are unforgiving: when you add a dependency that is itself 99.9 percent available, and call it on every request, the combined availability drops below the weakest link unless you add retries or a cache in front of it.

## Where you meet it

You meet availability in service level objectives, on the status pages of every cloud, and in the design of a failover pair. Managed databases advertise nines, and the trade-off against consistency has a name in the [[cap theorem]]. When a team says a system is "highly available" they mean it keeps answering through the loss of a machine, which is what spreading across zones and regions buys.

## Related terms

- [[durability]]
- [[sla]]
- [[slo]]
- [[failover]]

## Used in

- [50 Storage](/cloud/cloud-storage)
- [59 The trade-offs](/mental-model/the-tradeoffs)
