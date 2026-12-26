---
title: Cache invalidation
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Redis documentation, "Keyspace notifications"
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 1
---

[[Cache invalidation]] decides when a cached value is stale and removes or refreshes it. It is the hard half of caching, because the store changed and every copy of the value has to agree. A wrong rule serves stale data with no error to warn you.

:::hurry[In a hurry]
Cache invalidation is the rule for when a cached copy is stale and how it is removed or refreshed. It is the hard half of caching, because once the source changes every copy of the value is wrong, and a wrong rule serves stale data with no error to warn the caller. There are two families. A TTL lets the value expire on its own, which is simple and tolerates staleness up to the window. An explicit delete removes the key as soon as a write happens, which is fresher but has to reach every cache that holds the key, usually through a [[pub/sub]] message or a change event. The classic bug is ordering: delete the cache and then write the store, and a read between the two refills the old value, which then outlives the write. Write the store first, then delete the cache. The trade-off is that store-first alone still leaves a race a late fill can win, so a key version or a [[write-through]] is layered on top, with a short TTL as the floor that bounds any missed stale entry.
:::

:::plain[In plain terms]
In plain terms, cache invalidation decides when a cached value is stale and removes or refreshes it, which is the hard half of caching.
:::

## Requirements

- Remove or refresh a cached value when the source changes.
- Reach every cache that holds the key, not just one.
- Cope with a delete that fails or races with a read.

## Core entities

- **TTL:** the time after which the entry expires on its own.
- **Explicit delete:** removing the key as soon as a write happens.
- **Invalidation event:** a message that tells every cache to drop the key.

## High-level design


:::beginner[Like I'm new]
A cache keeps a copy of a value so the next reader does not have to fetch it from the slow original. That works until the original changes. Now the copy is wrong, and worse, it looks fine: there is no error, the reader just gets an old value and believes it. The job of cache invalidation is to decide when a copy is stale and get rid of it, or replace it.

There are two common ways. One gives every copy a shelf life: after a set time it expires on its own, and the next reader fetches a fresh one. That is simple, and the only cost is that the value can be out of date until the timer runs out. The other deletes the copy the moment the original is written, so the next reader is forced to fetch it again. That is fresher, but the delete has to reach every machine that holds a copy, which is the hard part once there is more than one cache.

There is also a trap in the order of the two steps. If you delete the cached copy and then write the original, a reader can slip in between, miss the copy, read the old original, and put the old value back into the cache, where it survives the write. Writing the original first and deleting the copy after is the fix. Think of a shop that changes a price on the shelf but leaves the old price in the window, so a customer trusts the wrong number. The one idea to carry: keep the original first, clear every copy, and time-bound anything you miss.
:::
Two families cover most cases. A TTL lets the value expire, which is simple and tolerates staleness up to the TTL. An explicit delete removes the key at write time, which is fresher but must reach every cache that holds it, usually through [[pub/sub]] or a change event.

Many systems use both: an explicit delete for freshness, and a short TTL as a backstop for a missed delete.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Deleting the cache and then writing the store is the classic bug: a read between the two refills the cache with the old value, which then outlives the write. Write the store first, then delete the cache.

Store-first alone does not close the race: a reader that loaded the old value can still fill the cache after the delete. Version the key, or write through the cache, so a late fill cannot win, and keep a TTL as the floor that bounds how long any missed stale entry survives.

## Check yourself

:::check[Why is deleting the cache before writing the store the wrong order?]
A read between the two can refill the cache with the old value, which then outlives the write. Write the store first, then delete the cache, and version the key so a late fill cannot win and a TTL bounds any missed stale entry.
:::

:::quiz[What is the safe order to update a store and its cache?]
+ Write the store first, then delete the cache entry
- Delete the cache first, then write the store
- Write both at the same instant
! Writing the store first means a read that refills the cache reads the new value. Deleting first lets a read refill the old value, which then outlives the write.
:::
