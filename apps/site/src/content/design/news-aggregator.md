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

:::hurry[In a hurry]
A news aggregator pulls stories from hundreds of sources and shows each reader one ranked list. The gathering is a crawl and a feed ingest; the hard part is dedupe. The same event arrives from a dozen outlets with different headlines and urls, and the reader must see it once. Exact url matching catches little, because outlets rewrite headlines, so articles are hashed and clustered by the useful signals: the body text, the entities, and the publish window. A story is the cluster, and it carries the count of sources that reported it, which doubles as a ranking signal. Clustering runs on a stream, so a story merges as new articles land rather than in a nightly batch, and the read ranks by topic match and recency. The failure that bites is the breaking story: every source publishes within minutes, ingest spikes, and naive dedupe shows the same event twenty times. A [[sliding window]] on the cluster and a similarity threshold keep the flood to one story while the stream absorbs the burst.
:::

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

:::beginner[Like I'm new]
Think of a newsstand that collects every newspaper in the city each morning. Ten papers may carry the same big story with ten different headlines. A reader does not want ten copies of one story; they want each event once, ordered by what matters to them. The whole job is spotting the duplicates and merging them.

The first surprise is that matching the web address does not work. Papers rewrite their headlines and their links, so the same story has a different url at every outlet. What does match is the content: the words in the body, the names and places it mentions, and when it was published. So the system reads each article and boils it down to those signals, then groups articles that are close enough into one story. The story, not the article, is what the reader sees, tagged with how many outlets ran it.

The second surprise is timing. A big event breaks everywhere at once, so articles pour in together. If the grouping ran only once a night, the reader would see the flood all day as separate items. So the grouping runs live as articles arrive, and it watches a short recent window so a fresh burst merges into the story already forming rather than starting a new one.

That is the design: boil each article to its content signals, cluster the near-duplicates into one story as they arrive, and rank the stories per reader. The one idea: dedupe by what the article says, not by where it lives, and merge it while the news is still breaking.
:::

Dedupe is the design. Exact url matching catches little, because outlets rewrite headlines; the useful signals are the body text, the entities, and the publish window. Articles are hashed and clustered by similarity, and a story is the cluster, so the reader sees one entry with a source count. Clustering runs on a stream, so a breaking story merges as articles arrive rather than in a nightly batch. The failure that bites is the breaking story: every source publishes within minutes, the ingest spikes, and naive dedupe shows the same event twenty times. A [[sliding window]] on the cluster and a similarity threshold keep the flood to one story, and the stream absorbs the burst.

## Check yourself

:::check[Why is dedupe the design, and why not match on the URL?]
Outlets rewrite headlines, so exact URL matching catches little. Articles are hashed and clustered by body text, entities, and publish window, so a breaking story merges into one entry as the articles arrive.
:::
