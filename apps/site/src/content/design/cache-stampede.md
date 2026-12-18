---
title: Cache stampede and thundering herd
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Marc Brooker, "Caching at scale with Redis", 2023
  - RFC 5861, HTTP Cache-Control Extensions for Stale Content, 2010
---

When a hot key expires, every caller misses at once and they all rebuild the same value from the store. The store sees a burst it was never sized for. This is the [[cache stampede]], and it turns a cache into the thing that takes the database down.

:::plain[In plain terms]
In plain terms, a cache stampede is many callers rebuilding the same expired key at once, which sends the store a burst it was never sized for.
:::

## Requirements

- Stop many callers from rebuilding the same key at once.
- Keep serving the hot key while it is being rebuilt.
- Not let the rebuild lock itself block forever.

## Core entities

- **Expiry:** the moment the hot key lapses.
- **Lock:** the flag that lets one caller rebuild.
- **Lease:** a lock with a TTL, so a dead holder frees it.
- **[[Stale-while-revalidate]]:** serving the old value while a refresh runs.

## High-level design

Let one caller take a short lock and rebuild the value while the rest wait briefly or serve the stale value. A lease with a TTL means a caller that dies holding the lock does not block every future rebuild. Stale-while-revalidate serves the old value and refreshes in the background, so no caller waits.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

A lock with no timeout is the trap: the first caller that dies while holding it blocks every rebuild after, so the key never refreshes and the lock is a new outage. Give the lock a short TTL.

If a rebuild runs longer than the lease, another caller can start a second one, so the first must renew its lease, and the store must reject a write whose lease token has expired. Otherwise the older rebuild can overwrite the newer result. Stagger the expiries of hot keys, with a little jitter, so they do not all lapse together.

## Check yourself

:::check[Why must a rebuild lock have a short TTL and a renewing lease?]
A caller that dies while holding the lock would otherwise block every rebuild, so the key never refreshes. The TTL lets another caller take over, and the lease token stops an older rebuild from overwriting the newer result. Hot keys also get jittered expiries.
:::
