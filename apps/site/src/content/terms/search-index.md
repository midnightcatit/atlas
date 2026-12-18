---
tier: working
domain: data
related: [inverted index, posting list, bm25, tf-idf]
last_reviewed: 2026-12-18
---

A store built for free-text queries and relevance ranking, whose job is to rank matches, not to be exact.

## In plain terms

:::plain[In plain terms]
A [[search index]] is a store built to answer free-text queries by relevance rather than exact match. It holds an [[inverted index]], a map from each word to the documents containing it, so a query can find candidates without scanning every document. Its job is to rank well, which means it may return approximate or slightly stale results in exchange for speed.
:::

## A concrete example

A site with 50 million product pages builds an inverted index over their titles and descriptions. A query for "blue running shoes" looks up each word's [[posting list|posting list]], intersects them, scores each candidate by how often the words appear and how rare they are, using a method such as [[bm25|BM25]], and returns the top 20 in a few milliseconds. A product added a second ago may not appear yet, because indexing runs behind the write.

## Where you meet it

You meet search indexes as Elasticsearch, OpenSearch, Solr, and in the search behind sites large and small. A full-text column in PostgreSQL is a small version of the same idea. They usually sit beside the database of record, which stays the source of truth while the index is rebuilt from it.

## Related terms

- [[inverted index]]
- [[posting list]]
- [[bm25]]
- [[tf-idf]]

## Used in

- [Design a news aggregator](/design/news-aggregator)
- [Design a proximity service](/design/proximity-service)
- [Design a web search engine](/design/search)
- [Design an e-commerce storefront](/design/storefront)
- [Design post search](/design/post-search)
- [Managed data stores](/cloud/managed-data)
