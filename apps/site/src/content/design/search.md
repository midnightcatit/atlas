---
title: Design a search service
last_reviewed: 2026-12-01
references:
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Stephen Robertson and Hugo Zaragoza, "The Probabilistic Relevance Framework: BM25 and Beyond", Foundations and Trends in Information Retrieval, 2009
  - Sergey Brin and Lawrence Page, "The Anatomy of a Large-Scale Hypertextual Web Search Engine", WWW, 1998
  - Dean and Ghemawat, "MapReduce: Simplified Data Processing on Large Clusters", OSDI, 2004
  - Elasticsearch Documentation, "Near real-time search", 2024
---

A search service turns a corpus of documents into an index, keeps the index fresh as documents change, and answers a query with a ranked list in milliseconds. The index is the whole idea: instead of scanning documents to find a word, it maps each word to the documents that contain it, so a query is a lookup and a merge rather than a scan. The work is building that index at scale, keeping it current, and ranking the matches so the best ones come first.

:::plain[In plain terms]
A search engine does not read every document when you search. It builds a second structure, an inverted index, that for each word holds the list of documents containing it. Searching for two words means taking the two lists and finding the documents in both, which is fast because the lists are short relative to the corpus. The price is that the index must be built and kept up to date, and that a word not in the index cannot be found, so how text is turned into words is a design decision with real consequences.
:::

## Requirements

Functional:

- Index documents, each with an id, a body, and structured fields such as title and author.
- Search by keyword, with phrase and boolean queries.
- Rank results by relevance, not just presence.
- Filter and facet by structured fields, such as a date range or a category.
- Update and delete documents, and see the change in results soon after.
- Paginate through results.

Non-functional:

- Query latency is low, tens of milliseconds at the tail for a common query.
- The index is fresh, so a new document is searchable within a few seconds.
- The system scales to a corpus that does not fit on one machine, and to a query rate far above the write rate.
- Search stays available during a reindex, which is the operation most likely to cause an outage.

Scale, as a worked example (all illustrative): 100 million documents, an average of 1 KB of text each, 10 thousand queries per second at peak, and an update rate of a few thousand documents per second. The corpus is around 100 GB of text before the index overhead, which is the number that forces sharding.

## The API

Two surfaces: indexing and search.

Indexing is a `PUT` of a document, keyed by its id, so indexing is idempotent.

```http
PUT /v1/documents/d_55231
Content-Type: application/json

{ "title": "Rate limiting at scale", "body": "A token bucket ...", "author": "u_42", "published": "2026-12-01" }
```

```json
{ "id": "d_55231", "indexed_at": "2026-12-01T09:14:02Z" }
```

The search is a `GET` with a query string and filters.

```http
GET /v1/search?q=rate+limit&filter=published%3A%5B2026-01-01,2026-12-31%5D&limit=10
```

```json
{
  "hits": [
    { "id": "d_55231", "score": 8.42, "title": "Rate limiting at scale", "snippet": "A token bucket ..." }
  ],
  "total": 137,
  "next_cursor": "eyJvIjo5OTl9"
}
```

The response carries a score and a snippet, and the cursor is the stable way to page, because results shift as the index changes. The `filter` is applied alongside the query, so a structured constraint and a text match run in one pass.

## The data model

The index is an [[inverted index]], and it has three parts: the term dictionary, the [[posting list|posting lists]], and the document store.

```
term dictionary:  term -> offset of its posting list
posting list:     [ (doc_id, term_frequency, positions), ... ] sorted by doc_id
document store:   doc_id -> { fields, stored text }
```

The term dictionary maps a word to where its posting list begins. The posting list is the sorted list of documents that contain the word, with how often the word appears and where, so a phrase query can check adjacency. The document store holds the original fields, so a result can be shown without a second lookup.

The text is not stored as raw words. It is analyzed into terms first, which is where the design has real consequences.

- [[tokenization]] splits the text into words, and the rules for that are language specific and matter: is "state-of-the-art" one term or four?
- [[stemming]] reduces a word to its root, so "running" and "runs" match "run". It improves recall and it can over-reach, so it is a choice.
- Stop words such as "the" are often dropped, because they appear in almost every document and their posting lists are huge and uninformative.

The ranking uses the term statistics. [[tf-idf]] scores a term by how often it appears in a document (the term frequency) times how rare it is across the corpus (the inverse document frequency), so a rare word is worth more than a common one. [[bm25]] is the standard refinement, described by Robertson and Zaragoza, and it adds saturation, so the tenth occurrence of a word adds less than the first, and a length normalisation, so a long document does not win just by being long.

The index is stored in segments. A segment is an immutable, sorted index over a batch of documents, and a search reads all the current segments and merges their results. Immutability is what makes the index cheap to cache and safe to read while a write is happening. A new document goes into a new small segment, and the segments are merged in the background into larger ones. This is the near-real-time model: a document is searchable once its segment is written and refreshable, and the merge is what keeps the number of segments small.

## The high-level design

The pipeline has a write side that builds the index and a read side that queries it.

:::figure[query-plan]

The index path:

1. A document is written, and the analyzer turns its text into terms.
2. The index writer appends the document to a new in-memory segment and records it in a write-ahead log, so a crash does not lose it.
3. The segment is refreshed, which makes it searchable, and the write-ahead log is no longer needed for it.
4. Background merges combine small segments into larger ones, and the log is trimmed.
5. The document is routed to one shard by the hash of its id, so all copies of the routing agree.

The query path:

1. The query arrives at a coordinating node, which analyzes the query text the same way the documents were analyzed.
2. The coordinator sends the query to every shard that holds a slice of the index, which is a [[scatter-gather]].
3. Each shard finds the matching documents, scores them, and returns its top K.
4. The coordinator merges the shards' results, applies the global ranking, and returns the top page.
5. The document store hydrates the ids into titles and snippets.

:::figure[hashing-ring]

## Scaling and the hard part

The hard part is keeping the index fresh without making reads slow, and the second hard part is sharding a ranked search.

**Freshness against merge cost.** An index is a set of immutable segments, and a search reads all of them, so many small segments make a search slow. The fix is to merge them, and the merge is expensive: it rewrites the same data. The tension is that a high update rate creates many small segments and forces frequent merges, which compete with the reads for I/O. The knobs are the refresh interval, which sets how long a document waits to become searchable, and the merge policy, which decides when small segments are combined. A shorter refresh means fresher results and more segments to read; a longer refresh means cheaper reads and a delay before a document is found. The near-real-time interval is the dial between the two.

**Sharding a ranked search.** A query must look at every shard, because the best match might be on any of them, so the query cost grows with the number of shards. Each shard returns its top K, and the coordinator merges them, but the coordinator cannot know the global top K without asking every shard for at least K results. This is why shard count is a real trade: more shards give more write throughput and a larger corpus, and every query pays a round trip to each of them. The number of shards is chosen for the corpus and the write rate, and the query fan-out is the cost you accept.

The rest of the scaling:

- **Replicas for reads.** The query rate is far above the write rate, so each shard is replicated and reads are spread across replicas. A replica can also serve as the failover for a shard that dies.
- **Routing.** A document's shard is chosen by the hash of its id, so an update goes to the same shard as the original and never duplicates. The shard map is small and changes rarely, and when it changes, a rebalance moves a shard rather than rehashing every document.
- **Caching.** Common queries are cached by their analyzed form and their filters, and the top results for a hot query are served from the cache without touching the shards.
- **Reindexing.** A change to the analyzer or the ranking means the whole index must be rebuilt. The safe way is to build the new index beside the old one, shadow queries against it, and switch the alias when it is ready, so the rebuild never touches the live index.

## Failure modes

- **A slow merge.** A large merge competes with queries and the tail latency rises. The merge policy is throttled so it never starves the read path.
- **A hot shard.** A query pattern or a routing bug sends most traffic to one shard. The shard is watched for query rate, not just size, and a hot shard is split or its replica count raised.
- **A stale result after an update.** The document was written but its segment is not yet refreshed, so a search misses it. The refresh interval bounds how long, and a search that must see its own write can refresh explicitly at the cost of a slower write.
- **A shard that is down.** Its replicas serve the queries, and the missing shard is rebuilt from a replica. A query that needs the down shard is degraded, and the coordinator reports partial results rather than failing the whole query.
- **A reindex that goes wrong.** The new index is wrong and the alias is switched. Because the old index still exists, the fix is to switch back, which is why the rebuild is done beside the live one.
- **An analyzer change that breaks matching.** A tokenization change makes old queries miss, because the documents were indexed with the old rules. This is why the analyzer is versioned and a change forces a reindex.

## Trade-offs

The first trade is recall against precision, and it is set by the analyzer. Aggressive stemming and stop-word removal match more documents, which raises recall, and they also match documents the user did not mean, which lowers precision. The analyzer is a tuning choice made against real queries, not a default.

The second trade is freshness against throughput. A shorter refresh interval makes new documents searchable sooner and forces more, smaller segments and more merge work. The interval is chosen to match how fresh the product needs results to be.

The third trade is exact ranking against speed. Scoring every matching document exactly is the most accurate and the slowest, so a service scores a candidate set and ranks that. The candidate set is gathered by the fastest matching, and the ranking is applied to a smaller set, which is why a search can be both fast and well ordered.

The alternative I did not pick is to search the documents directly with a database `LIKE` query or a scan. It needs no index to build and it is hopeless at scale, because it reads every document for every query. The inverted index is the structure that turns the scan into a lookup, and everything above is the cost of keeping that structure current.

## Where this leads

The search service is module 32, Algorithms and data structures, for the hash table and the sorted list behind the index and the merge that answers a query; and module 38, Distributed systems, for the sharding, the replicas, and the scatter-gather that gather a ranked result from many machines.
