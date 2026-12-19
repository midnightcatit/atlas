---
title: How a search index works
last_reviewed: 2026-12-16
references:
  - Elasticsearch guide, elastic.co/guide
  - Manning, Raghavan, and Schutze, Introduction to Information Retrieval, Cambridge, 2008
  - Alex Xu, System Design Interview, 2020
---

A [[search index]] maps each term to the documents that contain it, so a query finds matches without scanning a table. It analyzes text, ranks the matches by relevance, and returns the top of them. That is why full-text and faceted search is fast here and slow on a database that answers a query with LIKE.

:::hurry[In a hurry]
A search index maps each term to the documents that contain it, so a query finds matches without scanning a table. It analyzes text, ranks the matches by relevance, and returns the top of them, which is why full-text and faceted search is fast here and slow on a database that answers a query with a plain string compare. The [[inverted index]] is the design: one entry per term, an ordered postings list, and positions for phrase queries. Text is analyzed before it is indexed, lowercased and stemmed, so running matches runs and a keyword search is not a raw string compare. Ranking weighs a rare term above a common one, so the best match sorts first. The parts that bite are sync and pagination. Indexing is near real time, not instant, so the index is fed from [[change data capture]] and not a dual write, and a deep offset makes every shard sort its whole match set, so a search-after cursor is used instead.
:::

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

:::beginner[Like I'm new]
Think of the index at the back of a big book. Instead of reading every page to find a word, you turn to the back, find the word, and it lists the pages where it appears. A search index is that, built for a huge set of documents: for each word, a list of the documents that contain it. To answer a question you look up the words, gather the lists, and show the best matches first.

The first idea is the word list, or inverted index. The whole point is to avoid scanning. Finding a document by its words becomes a lookup, not a walk through everything. Each word keeps an ordered list of the documents that use it, with enough detail to handle phrases, not just single words.

The second idea is tidying the text before it goes in. The same word appears as running, runs, and ran. If you file each exact spelling, then a search for running misses runs. So the words are folded to a common form first, which is the difference between a search that understands language and one that matches strings character by character.

The third idea is ordering the results. A word that appears almost everywhere is weak evidence; a rare word is strong. So a match on a rare word outranks a match on a common one, and the best answers float to the top.

The last idea is what breaks it quietly. The index is not updated the instant a document changes; there is a short lag, so feeding it from the source of truth has to be reliable, not a second write that can fail on its own. And paging deep into results forces every shard to sort everything it matched, so you page from where you left off instead. The one idea: map words to documents, fold the text before filing it, rank by how rare the match is, and keep the index fed and paged carefully.
:::

The inverted index is the design: one entry per term, an ordered postings list, and positions for phrase queries. Text is analyzed before it is indexed, lowercased and stemmed, so running matches runs, which is the difference between a keyword search and a string compare. Ranking weighs a rare term above a common one, so the best match sorts first. The parts that bite are sync and pagination: indexing is near real time, not instant, so feed it from [[change data capture]] and not a dual write, and a deep offset makes every shard sort its whole match set, so use a search-after cursor instead.

## Check yourself

:::check[Why is the text analyzed before it is indexed?]
Lowercasing and [[stemming]] make running match runs, which is the difference between a keyword search and a string compare. The inverted index of one entry per term and an ordered postings list is what makes that search fast, and a deep offset is avoided with a search-after cursor.
:::
