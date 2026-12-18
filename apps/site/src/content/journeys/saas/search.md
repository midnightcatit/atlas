---
title: Search
last_reviewed: 2026-12-02
references:
  - Manning, Raghavan, and Schütze, Introduction to Information Retrieval
  - Robertson and Zaragoza, The Probabilistic Relevance Framework: BM25 and Beyond
---

Search is the feature that makes a product's data usable. It turns a query into a ranked list of results, and the whole design is a tension between how fast it answers and how fresh the index is. Like the cache, it is a copy of your data in a structure built for a different access pattern than the database.

:::plain[In plain terms]
A database can find a row by its key, but it is bad at "find everything that mentions this word." Search builds a second copy of the data, turned inside out, so each word points at the documents that contain it. That structure is the index, and it is what makes a query fast.
:::

## The job

- **Match.** Find the documents that contain the query terms.
- **Rank.** Order them by how likely they are to be relevant, usually [[bm25]] or a learned model.
- **Filter.** Restrict to the tenant, the permissions, and the facets, which for a [[multi-tenant]] product is not optional.

## The API

```
POST /search      { query, filters, page } -> ranked hits with snippets
POST /index       upsert a document and re-index it
```

The interesting parameters are the filters. A search that returns results the caller is not allowed to see is a security bug, so permissions are applied inside the index, not after the ranking.

## The data model, the inverted index

The core structure is the [[inverted index]]: a map from each term to a [[posting list]] of the documents that contain it, with term positions. Building it is a pipeline:

1. **Tokenize and normalize.** Split text into terms, fold case, and stem or lemmatize.
2. **Index.** Write each term to its posting list, with a weight from [[tf-idf]] or BM25.
3. **Shard and replicate.** Split the index by document or by term, and copy each shard for read capacity.

A query is then a set intersection over posting lists, scored and ranked.

## Scaling and the hard part

The hard part is **freshness versus speed**. A batch rebuild is simple and slow; a per-document update is fast and fragments the index. The usual answer is **near-real-time** indexing: documents are buffered and flushed into a searchable segment every second or so, with segments merged in the background. You accept a short window where a just-written document is not yet findable, and you tune the window.

## Failure modes

- **Index drift.** The index and the database disagree after a failed write. The fix is a write path that updates both in order, or a reindex that can rebuild from the source of truth.
- **A hot query.** One expensive query, run often, can dominate the cluster. Cache it or bound it.
- **Tenant leakage.** A filter bug returns another tenant's data. Test it as a security property, not a feature.

## Where the time goes

A well-built index answers a simple query in single-digit milliseconds, nearly all of it memory and posting-list traversal, not ranking. It is the same cache-and-[[SIMD]] work as any other structure, in module 38, wearing a text-search hat. The ranking model is the part that costs, which is why the first version uses BM25 and not a neural re-ranker.
