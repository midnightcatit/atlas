---
title: Materialized views
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - PostgreSQL documentation, "Materialized Views"
  - Martin Fowler, "Materialized View", martinfowler.com/eaaDev
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
---

A [[materialized view]] stores the result of an expensive query, so a read returns a precomputed answer instead of running the query. It trades write cost and a little staleness for cheap reads, which is a good trade when the same heavy query runs often.

:::plain[In plain terms]
In plain terms, a materialized view stores the result of an expensive query ahead of time, so a read returns a precomputed answer.
:::

## Requirements

- Answer an expensive query without running it on every read.
- Keep the stored result close enough to the live data.
- Keep the refresh cheaper than the query it replaces.

## Core entities

- **View:** the stored result of the query.
- **Refresh:** the job that rebuilds the view from the source.
- **Staleness window:** how far the view can be behind.

## High-level design

The view is built once and stored, then refreshed when the source changes. A full refresh rebuilds everything; an incremental refresh updates only the rows that changed. Reads hit the view and skip the joins and the aggregation.

The refresh schedule sets the staleness: often means fresh and costly, rarely means cheap and stale.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Rebuilding the whole view on every change is the naive start, and it is slower than the query it replaced. Refresh incrementally, but do not assume the cost tracks only the change rate: one changed source row can touch many rows of a joined view, so the number of affected view rows matters too.

Name the staleness in the product. A view refreshed nightly serves yesterday's numbers, and a dashboard that shows them as live is worse than one that says "as of last night".

## Check yourself

:::check[Why does incremental refresh not track the change rate alone?]
One changed source row can touch many rows of a joined view, so the number of affected view rows matters too. The staleness should also be named in the product, so a nightly view is not shown as live.
:::
