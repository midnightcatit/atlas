---
title: Multi-region and geo-distribution
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 5
  - Google, "Site Reliability Engineering", O'Reilly, 2016
  - Amazon Web Services, "Multi-Region Fundamentals", aws.amazon.com
---

[[Multi-region]] runs data and compute in several regions, so a reader is served from nearby and a whole region can fail without taking the product down. The price is the distance between the regions, which shows up as write latency and as consistency choices.

:::plain[In plain terms]
In plain terms, multi-region runs data and compute in several regions, so readers are close and a region loss is survivable.
:::

## Requirements

- Serve readers from a region near them, to cut latency.
- Survive the loss of a whole region.
- Keep the data consistent enough across regions for the product.

## Core entities

- **Region:** an independent location with its own compute and storage.
- **Replication:** copying data between regions.
- **Home region:** the region that owns a piece of data for writes.
- **Geo-routing:** sending a user to the nearest region.

## High-level design

Data is either replicated across regions or split by region. Synchronous replication makes a write wait for the cross-region round trip; asynchronous replication acknowledges the write in its home region and lets a remote read be stale. Splitting by region keeps writes local and makes a global read hard. Most systems mix the two: local data stays local, and shared data lives in one home region or a consensus group.

A reader is routed to the nearest region, and a write is routed to the region that owns the data.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Writing to one region and reading from all is the trap: every write pays a cross-region round trip, so the product feels slow everywhere. Keep writes near the user, and accept that a global invariant needs a single region or a consensus group to hold the order.

A global write is the hardest part. If two regions accept writes to the same record during a partition, the copies conflict, so give each record a home region or a rule to merge.

## Check yourself

:::check[Why keep writes near the user instead of writing to one region?]
Writing to one region and reading from all makes every write pay a cross-region round trip, so the product feels slow everywhere. A global invariant is kept in one region or a consensus group, and each record can have a home region.
:::
