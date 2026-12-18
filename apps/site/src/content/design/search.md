---
title: Design a web search engine
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Stephen Robertson and Hugo Zaragoza, "The Probabilistic Relevance Framework: BM25 and Beyond", 2009
  - Sergey Brin and Lawrence Page, "The Anatomy of a Large-Scale Hypertextual Web Search Engine", WWW, 1998
  - Dean and Ghemawat, "MapReduce: Simplified Data Processing on Large Clusters", OSDI, 2004
  - Elasticsearch Documentation, "Near real-time search", 2024
---

A web search engine turns a corpus of documents into an index, keeps the index fresh as documents change, and answers a query with a ranked list in milliseconds. The index is the whole idea: instead of scanning documents to find a word, it maps each word to the documents that contain it, so a query is a lookup and a merge, not a scan.

:::plain[In plain terms]
Searching a word across the whole web by reading every page would take forever. Instead the engine builds a lookup table: for each word, the list of pages that contain it. A query looks up a few words, merges their lists, and ranks the results. Keeping that table fresh and fast is the whole job.
:::

## Requirements

- Crawl the web, or a corpus, and keep a copy of each document.
- Answer a query with a ranked list of documents in milliseconds.
- Support free text, phrase, and boolean queries, with filters.
- Keep the index fresh as documents are added, changed, and deleted.
- Rank by relevance, not just by match, and tolerate typo and synonym noise.

Below the line: spell correction, personalization, and snippet generation. Queries are far more frequent than crawls, so the read path is optimized hardest. Freshness of minutes is acceptable for most pages.

## Core entities

- **Document:** a fetched page, stored as a blob with its metadata.
- **Term:** a normalized token; the index maps a term to the documents containing it.
- **Posting:** one entry in that list: a document id plus term frequency and position.
- **Index shard:** a slice of the [[inverted index]], the unit of scale and replication.
- **Query:** the parsed user request, evaluated against the shards and merged.

## API

```http
GET /v1/search?q=distributed+systems&limit=10
```

```json
{ "results": [ { "url": "https://...", "title": "...", "score": 12.4 } ] }
```

The query is parsed into terms and operators, matched against the [[inverted index]], and scored. Ranking blends term frequency, inverse document frequency, and a link or freshness signal.

## High-level design

1. A crawler fetches pages and stores them in an [[object storage]].
2. An indexer parses each page, builds postings, and writes them to the [[search index]].
3. The index is sharded, so a query fans out to a few shards and merges their top results.
4. Freshness comes from indexing each change off a [[distributed log]], not from dual-writing.
5. A query service parses, routes to shards, merges, ranks, and returns snippets.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The index is the design, and it has two halves that must stay in step. The [[document store]] holds the full pages; the [[search index]] holds the postings. Writes go through a log, and the indexer builds new segments, which are made visible atomically. A reindex is built behind an alias and swapped, so a live query never sees a half-built index. Ranking is tuned against recall, because a perfect ranking of the wrong candidate set is useless. The failure that bites is a mapping change or a reindex run against the live index, which slows or breaks every query because there was no alias to swap behind.

## Check yourself

:::check[Why is a reindex built behind an alias and swapped?]
A reindex run against the live index slows or breaks every query. Building behind an alias and swapping makes the new segments visible atomically, so a live query never sees a half-built index, and ranking is tuned against recall.
:::
