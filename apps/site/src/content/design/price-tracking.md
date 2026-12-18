---
title: Design a price tracker
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - camelcamelcamel, "How it works", 2024
  - Olston and Najork, "Web Crawling", Foundations and Trends in Information Retrieval, 2010
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - IETF, RFC 9309, Robots Exclusion Protocol, 2022
---

A price tracker watches many product pages and alerts users on price drops. It is a crawl with a per-user subscription: fetch each tracked page on a schedule, extract the price, compare it to the last seen value, and notify the subscribers when it falls. The design is a large, polite crawl plus a [[fan-out]] of alerts.

:::plain[In plain terms]
You ask a site to tell you when an item gets cheaper. The system checks the product page on a schedule, remembers the last price, and when the price drops it tells everyone watching that item. The work is checking millions of pages without hammering any one store.
:::

## Requirements

- Track a product page and record its price over time.
- Detect a drop and notify the watchers.
- Fetch each page on a schedule without overloading the site.
- Scale to millions of tracked products.
- Keep price history so a chart can be drawn.

Below the line: multiple retailers for one product and alerts on any change. The crawl is the cost, so the design optimizes fetching and comparison. A price seen a few minutes late is fine; a dip that lasts between two fetches can be missed, and the fetch interval bounds that.

## Core entities

- **Product:** a tracked page, identified by url and retailer.
- **Price point:** a `(time, price)` sample, the history.
- **Watcher:** a user subscribed to a product with a target price.
- **Alert:** a notification sent when the price drops to or below a watcher's target.

## API

```http
POST /v1/products/track   { "url": "https://...", "threshold": 199.00 }
GET  /v1/products/{id}/history
```

```json
{ "points": [ { "ts": "...", "price": 219.00 }, { "ts": "...", "price": 189.00 } ] }
```

The track call registers a product and a target price. The history read returns the price series for a chart.

## High-level design

1. Tracked urls enter a scheduling queue with a per-retailer [[rate limit]].
2. Fetchers pull each page politely and store the html in an [[object storage]].
3. An extractor parses the price and appends a price point.
4. A comparison checks the new price against the last and each watcher's target.
5. A price at or below a watcher's target fans out an alert to that watcher through a [[message queue]].

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The crawl is the design, and politeness is the constraint. Tracked urls are partitioned by retailer, so one store's pages are fetched by one set of workers under its rate limit, and the schedule spreads the fetches. The price history is append-only, one row per sample, cheap and easy to chart. The failure that bites is a retailer that changes its page layout or blocks the fetcher: the extractor silently returns no price, the tracker misses drops, and users stop trusting it. So extraction failures are alarmed, not swallowed, and a blocked fetcher backs off. Alerts are deduped by the price-point id, so a retry does not spam but a later drop to the same price still alerts.

## Check yourself

:::check[Why must extraction failures be alarmed rather than swallowed?]
A retailer that changes its layout or blocks the fetcher makes the extractor return no price, so the tracker silently misses drops and users stop trusting it. Alarms and backoff expose the failure, and alerts are deduped by the price-point id.
:::
