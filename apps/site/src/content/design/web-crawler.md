---
title: Design a web crawler
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Allan Heydon and Marc Najork, "Mercator: A Scalable, Extensible Web Crawler", World Wide Web, 1999
  - Olston and Najork, "Web Crawling", Foundations and Trends in Information Retrieval, 2010
  - IETF, RFC 9309, Robots Exclusion Protocol, 2022
  - Junghoo Cho and Hector Garcia-Molina, "Effective Page Refresh Policies for Web Crawlers", ACM TODS, 2003
---

A web crawler starts from a few seed pages, follows the links it finds, and downloads page after page, building a copy of the web. The hard parts are not the download. They are deciding what to fetch next, not fetching the same page twice, not hammering one site, and coming back to the pages that changed.

:::plain[In plain terms]
A crawler is a robot that reads web pages, writes down the links on each one, and follows them. The tricky parts are not reading a page: they are not reading the same page twice, not flooding one site with requests, and deciding which pages to revisit because they probably changed.
:::

## Requirements

- Start from a seed set and follow links to discover new pages.
- Fetch each page at most once per crawl cycle, and store its content.
- Respect `robots.txt` and per-host rate limits, so no site is overloaded.
- Prioritize and re-crawl pages by how often they change.
- Survive a frontier far larger than memory, and recover it after a crash.

Below the line: content dedupe, canonicalization, and a politeness budget per host. The crawl is continuous, so the design is a steady state, not a batch. A missed page is cheap; a banned IP or an overloaded host is not.

## Core entities

- **URL:** a normalized address, the unit of the frontier.
- **Frontier:** the queue of urls to fetch, prioritized, deduped, larger than memory.
- **Fetcher:** a worker that performs one [[HTTP]] request under a per-host budget.
- **Document:** the fetched page and its content hash, stored durably.
- **Link:** an edge from a page to a url, discovered by parsing.

## API

Internal surfaces: a frontier push, a fetch result, and a control endpoint.

```text
frontier.push(url, priority)
frontier.pop() -> url
```

```http
PUT /v1/documents/{url_hash}
{ "status": 200, "content_hash": "a1b2...", "links": [ "https://..." ] }
```

The frontier is the queue that everything reads and writes. A fetch is a single polite request, and the result is a document plus the links to enqueue next.

## High-level design

1. Seed urls enter the frontier, prioritized by estimated value.
2. Fetchers pop urls, checking the per-host budget and `robots.txt` first.
3. Each fetched page is stored in an [[object storage]] and hashed for dedupe.
4. The parser extracts links, normalizes them, and pushes unseen ones back to the frontier.
5. A scheduler re-enqueues known urls based on their observed change rate.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The frontier is a queue too large for memory. It is partitioned by host, so one host's queue is drained by one worker under its own rate budget. Seen urls live in a compact set, a partitioned hash set or a [[Bloom filter]], checked before a url is enqueued; a false positive only skips a page, and a scheduled re-crawl enters through a separate revisit path that bypasses the seen check. Pages go to an [[object storage]], and re-crawl priority comes from an observed change rate, the share of past fetches that found a change. The failure that bites is a crawler that ignores per-host limits: it floods one site, gets blocked, and the retry loop becomes a storm.

## Check yourself

:::check[Why is the frontier partitioned by host?]
The frontier is a queue too large for memory, and one host's queue drained by one worker respects that host's rate budget. Ignoring per-host limits floods one site, gets the crawler blocked, and turns the retry loop into a storm.
:::
