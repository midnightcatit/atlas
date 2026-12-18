---
title: Caching strategies
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Redis documentation, redis.io/docs
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 1
---

A cache holds a copy of hot data closer to the reader, so a repeated read skips the slow store. The strategy is the answer to two questions: who fills the cache, and when the store is written. Those two choices cover [[cache-aside]], [[read-through]], [[write-through]], and [[write-behind]].

:::plain[In plain terms]
In plain terms, a cache holds a copy of hot data closer to the reader. The strategy is who fills it and when the store is written.
:::

## Requirements

- Answer a repeated read without hitting the slow store.
- Keep the cache from serving data older than the product can tolerate.
- Bound the cache, so it does not grow without limit.

## Core entities

- **Cache entry:** one value under one key.
- **TTL:** how long an entry stays before it expires.
- **Eviction:** which entry leaves when the cache is full.
- **Hit and miss:** whether a read found the entry.

## High-level design

Cache-aside has the application read the cache, and on a miss read the store and fill the cache. Write-through writes the cache and the store together. Write-behind writes the cache first and flushes the store later, which is faster and riskier.

The fill and the write policy set how fresh the cache is and how much the store is shielded.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Caching everything with no TTL and no eviction fills memory with cold data and never frees it, so writes start failing and the app falls back to the store the cache was there to protect. Set an eviction policy such as least-recently-used, and a TTL that matches how stale the data may be.

Write-behind adds a real risk: the cache can hold an update the store has not seen, so losing the cache loses that update and a cold read returns the old value. Back it with a durable write log or queue, or say plainly that the cache is not a source of truth.

## Check yourself

:::check[Why does a write-behind cache need a durable log behind it?]
The cache can hold an update the store has not seen, so losing the cache loses the update and a cold read returns the old value. A durable write log or queue makes the update survive, or the cache must be called what it is: not the source of truth.
:::
