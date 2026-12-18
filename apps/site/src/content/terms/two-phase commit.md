---
tier: working
domain: distributed systems
kind: protocol
related: [saga, transaction, consensus, distributed lock]
references:
  - Martin Kleppmann, Designing Data-Intensive Applications
last_reviewed: 2026-12-18
---

An atomic protocol across several nodes: a coordinator asks all to prepare, then tells all to commit. Simple to describe and fragile when the coordinator fails.

## In plain terms

:::plain[In plain terms]
[[Two-phase commit]] makes a change across several databases happen either everywhere or nowhere. A coordinator asks every participant to prepare, meaning vote whether it can commit and lock the resources. If all vote yes, the coordinator tells them all to commit; if any votes no, it tells them all to abort. The two phases are the vote and the decision, and they give atomicity across systems that each have their own transaction.
:::

## A concrete example

A coordinator asks two databases to prepare a transfer that debits one and credits the other. Both lock the rows and vote yes. The coordinator writes commit to its own log and then tells both to commit. If the coordinator crashes after the votes but before the decision, the participants hold their locks and are blocked until it recovers and reads its log. That blocking window is the protocol's weakness.

## Where you meet it

You meet two-phase commit in distributed databases such as PostgreSQL with prepared transactions, in XA transactions across an application server and databases, and in older enterprise systems. Modern designs often avoid it in favour of sagas, because a failed coordinator can block every participant until it comes back.

## Related terms

- [[saga]]
- [[transaction]]
- [[consensus]]
- [[distributed lock]]

## Used in

- [Two-phase commit](/design/two-phase-commit)
- [Distributed systems](/software/distributed-systems)
