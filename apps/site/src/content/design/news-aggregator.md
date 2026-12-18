---
title: Design a news aggregator
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Google News, "How Google News works", 2024
  - Olston and Najork, "Web Crawling", Foundations and Trends in Information Retrieval, 2010
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A news aggregator gathers news from many sources, deduplicates it, and ranks it per reader. The gathering is a crawl and a feed ingest, and the hard part is the dedupe: the same story arrives from a dozen outlets with different headlines and urls, and the aggregator must show it once. Ranking then orders the merged stories for each reader.

:::plain[In plain terms]
A news app pulls stories from hundreds of sites, many of them covering the same event. It has to notice that ten articles are the same story and show one, then order the day's stories for each person. The gathering and the dedupe are the work; the reading is a ranked list.
:::

## Requirements

- Ingest articles from many sources on a schedule.
- Detect and merge duplicate stories from different outlets.
- Rank stories per reader by topic and recency.
- Keep the corpus fresh as sources publish and update.
- Handle a breaking story that floods every source at once.

Below the line: personalization, topic clustering, and summaries. The corpus is public and read-heavy, so the design optimizes ingest and dedupe. A duplicate shown once is a product requirement, not a nicety.

## Core entities

- **Source:** a feed or site the aggregator pulls from.
- **Article:** a fetched item, with a url, headline, and body.
- **Story:** a cluster of articles about one event, the unit shown.
- **Topic:** a tag that groups stories for ranking and browsing.

## API

```http
GET /v1/stories?topic=tech&cursor=...
```

```json
{ "stories": [ { "id": "s_1", "title": "...", "sources": 7 } ] }
```

The read returns stories, not articles. A story carries the count of sources that reported it, which is also a ranking signal.

## High-level design

1. Ingest workers pull each source's feed and fetch new articles.
2. Articles are stored and published to a [[distributed log]].
3. A [[stream processing]] job extracts features and clusters articles into stories.
4. Stories are indexed in a [[search index]] for topic and text queries.
5. A read ranks stories for the reader by topic match and recency.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Dedupe is the design. Exact url matching catches little, because outlets rewrite headlines; the useful signals are the body text, the entities, and the publish window. Articles are hashed and clustered by similarity, and a story is the cluster, so the reader sees one entry with a source count. Clustering runs on a stream, so a breaking story merges as articles arrive rather than in a nightly batch. The failure that bites is the breaking story: every source publishes within minutes, the ingest spikes, and naive dedupe shows the same event twenty times. A [[sliding window]] on the cluster and a similarity threshold keep the flood to one story, and the stream absorbs the burst.

## Check yourself

:::check[Why is dedupe the design, and why not match on the URL?]
Outlets rewrite headlines, so exact URL matching catches little. Articles are hashed and clustered by body text, entities, and publish window, so a breaking story merges into one entry as the articles arrive.
:::
