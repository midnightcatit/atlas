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

:::hurry[In a hurry]
A materialized view stores the answer to an expensive query ahead of time, so a read returns the stored result and skips the joins and the aggregation. The trade is plain: reads get cheap, but the stored result can fall behind the source, and something has to pay to keep it fresh. There are two ways to refresh. A full refresh rebuilds the whole view, which is simple but can cost as much as the query it replaced. An incremental refresh updates only what changed, and it is usually cheaper, but the cost does not track the change rate alone: one changed source row can touch many rows of a joined view, so the number of affected view rows matters too. Rebuilding on every single change is the naive start and is often slower than the original query. The other decision is staleness, and it belongs in the product, not only in the code: a view refreshed nightly serves yesterday's numbers, and a dashboard that shows them as live is worse than one that says as of last night. Pick the refresh by what the reader needs, keep the refresh cheaper than the query it replaces, and name the lag.
:::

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

:::beginner[Like I'm new]
A materialized view is a saved answer. Picture a shop that gets the same question all day: how much did we sell this week. Working it out from every receipt on each ask is slow. So instead you keep a sheet with the running total already added up, and when someone asks, you read the sheet. That sheet is the materialized view: the result of a slow calculation, stored, so the next person gets it at once.

The first catch is freshness. The sheet is only right until the numbers change. If a sale comes in after you wrote the total, the sheet is behind until you update it. So there are two moving parts: the stored answer, and a job that keeps the answer close to the truth. The job can rebuild the whole sheet, which is easy to reason about, or patch only the changed parts, which is cheaper when just a little moved. Patching sounds better, and usually is, but a single change can touch many rows of the saved answer, so the amount of work follows what the change touches, not only how often changes arrive.

The second catch is honesty. If the sheet is rebuilt once a night, then during the day it shows last night's total. That is fine as long as the page says so. The whole point of the view is speed; the price is a gap between the stored answer and the live data, and the design keeps that gap small enough for the reader and plainly labelled. The one idea: store the slow answer, refresh it against the source, and tell the reader how fresh it is.
:::

Rebuilding the whole view on every change is the naive start, and it is slower than the query it replaced. Refresh incrementally, but do not assume the cost tracks only the change rate: one changed source row can touch many rows of a joined view, so the number of affected view rows matters too.

Name the staleness in the product. A view refreshed nightly serves yesterday's numbers, and a dashboard that shows them as live is worse than one that says "as of last night".

## Check yourself

:::check[Why does incremental refresh not track the change rate alone?]
One changed source row can touch many rows of a joined view, so the number of affected view rows matters too. The staleness should also be named in the product, so a nightly view is not shown as live.
:::

:::quiz[What is a materialized view?]
+ A precomputed result stored as a table, so a read is fast but the view can be stale
- A query that runs on every read
- A cache that never expires
! A materialized view stores the result of a query, so reads skip the work, at the cost of a refresh that leaves it behind the source.
:::
