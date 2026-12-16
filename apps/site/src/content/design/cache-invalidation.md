---
title: Cache invalidation
last_reviewed: 2026-12-16
references:
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Redis documentation, "Keyspace notifications"
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 1
---

Cache invalidation decides when a cached value is stale and removes or refreshes it. It is the hard half of caching, because the store changed and every copy of the value has to agree. A wrong rule serves stale data with no error to warn you.

## Requirements

- Remove or refresh a cached value when the source changes.
- Reach every cache that holds the key, not just one.
- Cope with a delete that fails or races with a read.

## Core entities

- **TTL:** the time after which the entry expires on its own.
- **Explicit delete:** removing the key as soon as a write happens.
- **Invalidation event:** a message that tells every cache to drop the key.

## High-level design

Two families cover most cases. A TTL lets the value expire, which is simple and tolerates staleness up to the TTL. An explicit delete removes the key at write time, which is fresher but must reach every cache that holds it, usually through pub/sub or a change event.

Many systems use both: an explicit delete for freshness, and a short TTL as a backstop for a missed delete.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Deleting the cache and then writing the store is the classic bug: a read between the two refills the cache with the old value, which then outlives the write. Write the store first, then delete the cache.

A delete can still fail or arrive late, so keep a TTL as the floor. The TTL is what guarantees the entry eventually goes, even when the invalidation is lost.
