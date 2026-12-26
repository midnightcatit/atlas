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

:::hurry[In a hurry]
A cache stampede is what happens when a hot key expires: every caller misses at once, they all rebuild the same value from the store, and the store sees a burst it was never sized for. The cache, put there to protect the store, becomes the thing that takes it down. The fix is to let one caller rebuild while the rest wait briefly or keep the old value. The mechanism is a short lock, a lease, or [[stale-while-revalidate]], which serves the stale copy and refreshes in the background. The failure that bites is the lock itself: a lock with no timeout, held by a caller that dies, blocks every rebuild after it, so the key never refreshes and the lock becomes a new outage. Give it a short TTL, and carry a lease token so a rebuild that runs long cannot overwrite a newer result. The trade-off is a little staleness for a store that stays up, and the cheap preventive step is to stagger the expiries of hot keys with jitter so they do not all lapse together.
:::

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


:::beginner[Like I'm new]
When a cached value expires, the next reader has to go and rebuild it from the slow original. Usually that is one reader, and it is fine. But a popular value is being read by thousands of people at the same time, and the moment it expires they all miss together and all rush to rebuild the same thing. The slow original suddenly gets thousands of identical requests at once and can fall over. That rush is a cache stampede.

One fix is to let a single reader rebuild while the others wait a moment or keep using the old value until the fresh one is ready. A lock makes one reader the builder and holds the rest back briefly. A lease is a lock that expires on its own, so if the builder dies the others are not stuck waiting for it forever. Serving the old value while a refresh happens in the background is another way, and nobody waits at all.

Two details matter. The lock must have a timeout, because a builder that dies while holding it would otherwise block every rebuild after it forever. And a rebuild that takes longer than its lease can be overtaken by a second one, so the older result must not overwrite the newer. Think of a room where the light bulb has just burned out: if everyone rushes to change it, they get in each other's way, so one person changes it while the rest wait in the dark for a moment. The one idea to carry: one builder at a time, and never let a lock live forever.
:::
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

:::quiz[What is a cache stampede?]
+ Many callers miss the same key at once and all rebuild it, loading the origin
- One caller repeatedly misses the same key
- The cache evicts keys too early
! When a hot key expires, every caller that misses tries to rebuild it. A lock or lease lets one rebuild while the rest wait.
:::
