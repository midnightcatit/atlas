---
tier: working
domain: distributed systems
kind: mechanism
related: [distributed lock, fencing token, leader election, split brain]
last_reviewed: 2026-12-18
---

A grant with an expiry, so a holder that dies does not keep it forever and the system can hand it to another.

## In plain terms

:::plain[In plain terms]
A lease is a grant with an expiry, a lock with a clock attached. It lasts until a stated time, and if the holder does not renew it, it lapses on its own. That solves the problem a plain lock has: a client that crashes while holding it would otherwise block everyone forever. With a lease, the failure clears itself once the time runs out and the system can hand the grant to someone else.
:::

## A concrete example

A client takes a lease on a lock for ten seconds and renews it every three while it works. If the client dies, it simply stops renewing, and after ten seconds the lease expires and another client can take it. The danger is a client that pauses, perhaps for a long garbage-collection stop, past its lease and then acts anyway. A [[fencing token]], a number that rises with each lease, lets the protected resource reject any action from an old lease, which closes that gap.

## Where you meet it

You meet leases in distributed locks built on a [[coordination service]] like etcd or ZooKeeper, in the way a distributed file system grants a chunk to a server, and in [[leader election]], where the leader holds a time-limited mandate that it must keep renewing. The lease is the standard answer to a lock that must survive a crash, and the fencing token is the standard answer to the pause that outlives it. Together they let a system recover from a dead holder without a person in the loop.

## Related terms

- [[distributed lock]]
- [[fencing token]]
- [[leader election]]
- [[split brain]]

## Used in

- [44 Distributed systems](/software/distributed-systems)
