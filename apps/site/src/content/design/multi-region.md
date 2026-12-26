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

:::hurry[In a hurry]
Multi-region runs the product in several places at once, so a reader is served from nearby and the loss of one place does not take the whole thing down. The price is distance: the space between regions turns into write latency and into hard consistency choices. There are two basic shapes. Copy the data everywhere, or split it so each region owns its own. Copying everything makes a write either wait for a cross-region round trip, which is slow, or acknowledge locally and let a remote read be stale. Splitting keeps writes local but makes a global read hard. Most systems mix the two: local data stays local, and shared data lives in one home region or a [[consensus]] group that holds the order. A reader is routed to the nearest region, and a write goes to the region that owns the record. The trap is writing to one region and reading from all, because then every write pays the cross-region trip and the product feels slow everywhere. The hardest part is a global write: if two regions accept writes to the same record during a partition, the copies conflict, so each record gets a home region or a merge rule.
:::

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

:::beginner[Like I'm new]
Imagine a library chain with branches in every big city and one shared catalogue. A reader wants the book in the branch down the street, and a fire in one city should not close the whole chain. That is multi-region: the same product running in several places, each close to the people using it and able to stand on its own if another fails.

The obvious plan is to keep a copy of every book in every branch. Then any reader is served locally and any branch can burn down. The catch is the catalogue. When a new book arrives at one branch, the others only have it once the news travels, and travelling takes time. If you make the arrival wait until every branch has written it down, the person at the desk waits for the far cities, which is slow. If you do not wait, a reader in another city may look and not find a book added minutes ago. Every design here is a choice between those two: wait and be slow, or go fast and be briefly out of date.

So most chains split the work. The books people borrow in one city live in that city and move locally. The few things that must be the same everywhere, like a shared member list, live in one home branch and everyone asks it. A reader is sent to the nearest branch, and a change is sent to the branch that owns that record.

Two hard parts are worth naming. Writing everything in one branch while everyone reads everywhere makes every change pay the full trip, so keep writes near the reader. And when two branches accept a change to the same record at once, the copies disagree, so each record needs a single owner or a rule for merging. The one idea: run close to the reader, keep local data local, and give shared data one home.
:::

Writing to one region and reading from all is the trap: every write pays a cross-region round trip, so the product feels slow everywhere. Keep writes near the user, and accept that a global invariant needs a single region or a consensus group to hold the order.

A global write is the hardest part. If two regions accept writes to the same record during a partition, the copies conflict, so give each record a home region or a rule to merge.

## Check yourself

:::check[Why keep writes near the user instead of writing to one region?]
Writing to one region and reading from all makes every write pay a cross-region round trip, so the product feels slow everywhere. A global invariant is kept in one region or a consensus group, and each record can have a home region.
:::

:::quiz[What is a record's home region?]
+ The region that owns writes for it, so a write does not pay a cross-region round trip
- The region closest to the reader
- The region with the most replicas
! Each record has a home region that takes its writes, while reads can be served from replicas elsewhere. A global invariant stays in one region or a consensus group.
:::
