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
