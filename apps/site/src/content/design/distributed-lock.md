---
title: How a distributed lock works
last_reviewed: 2026-12-16
references:
  - Martin Kleppmann, "How to do distributed locking", 2016
  - Fowler and Joshi, Patterns of Distributed Systems, 2023
  - etcd concurrency documentation, etcd.io
---

A [[distributed lock]] lets one worker own a critical section across many machines, so two workers never run the same job at once. The lock is granted as a lease, with a token, and the resource that is guarded can tell a stale holder from the current one.

:::hurry[In a hurry]
A distributed lock lets one worker across many machines own a critical section, so two workers never do the same job at once. It is not a boolean but a lease: the holder gets a token with an expiry, so a worker that dies releases the lock when the lease runs out. The granting service must be strongly consistent, so a consensus-backed store such as etcd or ZooKeeper is the safe home. The dangerous failure is a paused holder: a worker freezes for a garbage-collection pause or a network stall, its lease expires, another worker takes the lock, and the first then wakes and acts too. The fix is a [[fencing token]]: each grant increments the token, and the guarded resource refuses any write with a token below the highest it has seen, so a stale holder becomes a rejected write instead of a corrupt one. A lock without fencing is a hope, not a guarantee, which is why Redlock on a plain cache carries caveats.
:::

:::plain[In plain terms]
A distributed lock is a way for many machines to agree that only one of them may do something right now. It is a lease with an expiry, so a machine that dies does not hold it forever.
:::

## Requirements

### Above the line

- Grant the lock to one worker at a time.
- Release it if the holder dies.
- Let the resource reject a stale holder.

### Below the line

- Base the grant on a consistent store.
- Bound the hold with a lease.
- Fence every write with a token.

## Core entities

- **Lease:** the time the lock is held.
- **Token:** a number that increases on each grant.
- **Fencing:** the resource's check of the token.
- **Critical section:** the guarded work.
- **Holder:** the worker that owns the lock.

## API

A worker acquires, renews while it works, and releases when it is done.

```text
acquire("cron:nightly")  -> token 41, lease 30s
renew(token)             -> lease 30s
release(token)
write(resource, token)   -> accepted only if 41 >= seen
```

## High-level design


:::beginner[Like I'm new]
A distributed lock is a way to make sure only one machine does a particular job at a time, even though the machines cannot see each other's memory. Think of one person at a time being allowed to edit a shared file: the lock is the key to the room.

The way to hold it is a lease rather than a plain flag. A worker asks for the lock and is given it for a limited time, along with a number. While it works it keeps renewing the lease, and if it dies the lease simply runs out and the lock is free for someone else, so a crashed worker does not hold the door shut forever. The service that hands out the lock has to be very reliable and agree with itself, so it is built on the same machinery that makes a small cluster agree on one truth.

The subtle danger is a worker that pauses. A machine can freeze for a moment, long enough for its lease to expire and another worker to take the lock, and then wake up and carry on as if it still held it. Two workers then act at once, which is exactly what the lock was meant to stop. The cure is to give each grant a rising number and have the shared resource refuse any action that carries an older number, so a late worker's action is simply rejected. Think of a hotel room key that stops working when your stay ends, and a front desk that checks the booking number before letting anyone in. The one idea to carry: hand out a lease with a rising number, and make the resource check the number.
:::
1. The worker asks the lock service for the key.
2. The service compares and sets the owner, with a lease.
3. The worker acts, and renews the lease if the work is long.
4. The resource rejects any write with a stale token.
5. On release, or on lease expiry, the next worker may take it.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The lease plus the [[fencing token]] is the design, and the pause is what it defends against. A worker can freeze for a garbage-collection pause or a network stall, lose the lease, and then wake and act late, so the lock alone is not enough. Each grant increments the token, and the guarded resource refuses any write below the highest token it has seen, which turns a late holder into a rejected write. The granting service must sit on a consensus store, so a lock on a plain cache cannot promise this. A lock without fencing is a hope, not a guarantee.

## Check yourself

:::check[Why is a fence token needed on top of a lease?]
A worker can freeze in a pause, lose the lease, then wake and act late. The resource rejects any write below the highest token it has seen, so a late holder's write is refused rather than applied, and the grant has to sit on a consensus store.
:::
