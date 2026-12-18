---
title: How a search index works
last_reviewed: 2026-12-16
references:
  - Elasticsearch guide, elastic.co/guide
  - Manning, Raghavan, and Schutze, Introduction to Information Retrieval, Cambridge, 2008
  - Alex Xu, System Design Interview, 2020
---

A [[search index]] maps each term to the documents that contain it, so a query finds matches without scanning a table. It analyzes text, ranks the matches by relevance, and returns the top of them. That is why full-text and faceted search is fast here and slow on a database that answers a query with LIKE.

:::plain[In plain terms]
A search index is a big lookup table from each word to the documents that use it. A query looks up the words, gathers the documents, and returns the best matches first, instead of reading every row.
:::

## Requirements

### Above the line

- Find documents by a term, fast.
- Rank the matches by relevance.
- Filter by a field, for facets.

### Below the line

- Stay in sync with the source of truth.
- Split the index so it scales.
- Keep a deep result set affordable.

## Core entities

- **Term:** an analyzed token from the text.
- **Postings list:** the documents that contain a term.
- **Document:** the indexed record.
- **Shard:** one partition of the index.
- **Score:** the relevance number that orders results.

## API

The interface is a query over terms and filters, and it returns ranked hits. There is no [[SQL]].

```text
GET /posts/_search
{ "query": { "match": { "body": "running shoes" } },
  "filter": { "term": { "lang": "en" } } }
```

## High-level design

1. The coordinator sends the query to every shard.
2. Each shard looks up the terms in its [[inverted index]].
3. It scores the matching documents and returns its top.
4. The coordinator merges the shard tops into one ranked list.
5. It fetches the stored fields for the final page.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The inverted index is the design: one entry per term, an ordered postings list, and positions for phrase queries. Text is analyzed before it is indexed, lowercased and stemmed, so running matches runs, which is the difference between a keyword search and a string compare. Ranking weighs a rare term above a common one, so the best match sorts first. The parts that bite are sync and pagination: indexing is near real time, not instant, so feed it from [[change data capture]] and not a dual write, and a deep offset makes every shard sort its whole match set, so use a search-after cursor instead.

## Check yourself

:::check[Why is the text analyzed before it is indexed?]
Lowercasing and [[stemming]] make running match runs, which is the difference between a keyword search and a string compare. The inverted index of one entry per term and an ordered postings list is what makes that search fast, and a deep offset is avoided with a search-after cursor.
:::
