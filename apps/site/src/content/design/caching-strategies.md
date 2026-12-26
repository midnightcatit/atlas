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

:::hurry[In a hurry]
A [[caching strategy]] answers two questions: who fills the cache, and when the slow store is written. The first gives cache-aside, where the application reads the cache and fills it on a miss, or read-through, where the cache layer does the filling itself. The second gives write-through, which writes the cache and the store together and pays on every write, or write-behind, which writes the cache first and flushes the store later, which is faster and can lose an update the store never saw. The failure that bites is a cache with no TTL and no eviction: it fills with cold data, never frees memory, writes start failing, and the app falls back to the store the cache was meant to protect. So the strategy needs a bound, an eviction policy such as least-recently-used and a TTL that matches how stale the data may be. The trade-off is memory for a saved lookup, and the one rule that matters is to call the cache what it is, and not the source of truth.
:::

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


:::beginner[Like I'm new]
A cache keeps a copy of common data close by, so a repeated read does not have to go all the way to the slow original every time. That much is simple. The design questions are who puts data into the cache, and what happens on a write.

On a read, either the application checks the cache first and, when the value is missing, reads the original and stores a copy, or the cache itself is wired to do that fill. On a write, either the cache and the original are written together, which keeps them in step but costs a slow write every time, or the cache is written first and the original is updated a little later, which is fast but can lose the update if the cache is lost before it is flushed.

There is also a rule that decides what leaves when the cache is full. Without it, the cache fills with data nobody reads and never lets go, writes start failing for want of room, and the application falls back to the slow original, which is exactly what the cache was there to spare. A policy that drops the least recently used entry, plus a shelf life on each entry, keeps it bounded. Think of a desk with a small tray for the papers you are working on now and a filing cabinet for the rest: the tray has to be emptied of papers you are done with, or nothing new fits. The one idea to carry: a cache is a bounded copy, and it is never the source of truth.
:::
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

:::quiz[What does a write-through cache do on a write?]
+ Writes to the cache and the store together, so the cache is never ahead of the store
- Writes to the cache and lets the store catch up later
- Writes to the store and leaves the cache stale
! Write-through keeps the cache and store in step on the write path, at the cost of a slower write. Write-behind is the faster, riskier alternative.
:::
