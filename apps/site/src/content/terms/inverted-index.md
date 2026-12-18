---
tier: working
domain: data
related: [posting list, bm25, tf-idf, stemming]
last_reviewed: 2026-12-18
---

A map from each term to the list of documents that contain it, so a query is a lookup instead of a scan.

## In plain terms

:::plain[In plain terms]
An [[inverted index]] is a map from each word to the list of documents that contain it. To find documents with a word, you look the word up and read its list, instead of reading every document to see whether it has the word. The lists are built once, when the documents are indexed, and then every search is a set of lookups rather than a scan.
:::

## A concrete example

Index a million documents and you get a list for each distinct word, each entry holding the ids of the documents that contain it and where. A query for two words looks up both lists and intersects them, so only documents with both survive. The results are then ranked, often by a score like [[bm25]] that weighs how often a word appears against how common it is, so a rare word counts for more.

## Where you meet it

You meet the inverted index inside every search engine and every full-text search in a database, from Lucene and Elasticsearch to the `MATCH` operator in a relational store. Building one means breaking text into words, a [[tokenization]], and often reducing them to a common root, a [[stemming]], so "ran" and "running" find the same page. The index is what turns a search from a full scan of everything into a quick set of list lookups.

## Related terms

- [[posting list]]
- [[bm25]]
- [[tf-idf]]
- [[stemming]]

## Used in

- [Design a web search engine](/design/search)
- [B2B SaaS: a click in a web app: Search](/journeys/saas/search)
