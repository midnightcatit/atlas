---
title: Design post search
last_reviewed: 2026-12-16
references:
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Elasticsearch Documentation, "Near real-time search", 2024
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

Post search indexes a stream of posts and searches them with filters and ranking. It differs from web search in the input: the documents are not crawled, they arrive as a live stream, and the index must reflect a post within seconds of it being written. The design is a stream feeding an index, with the write path and the read path kept apart.

:::plain[In plain terms]
New posts arrive constantly, and people search them right away. The search engine keeps a lookup table of words to posts, and it updates that table as posts are written. The index is fed from the same stream the rest of the app uses, so nothing has to write to two places at once.
:::

## Requirements

- Index each new post within seconds of it being written.
- Search by text, with filters such as author, time, and hashtag.
- Rank by relevance and recency.
- Keep the index fresh as posts are edited or deleted.
- Serve a search read without touching the primary post store.

Below the line: typo tolerance, phrase search, and personalization. The index is a derived store, so it can be rebuilt from the log at any time. Freshness of a few seconds is fine; a search that misses the last second is invisible.

## Core entities

- **Post:** the document indexed, with text and metadata.
- **Document id:** the post id, the key of the index entry.
- **Index shard:** a slice of the inverted index, the unit of scale.
- **Query:** the parsed search, with text and filters.

## API

```http
GET /v1/search/posts?q=launch&author=u_2&since=...
```

```json
{ "results": [ { "post_id": "p_9", "score": 8.1 } ] }
```

The query carries text and filters. The index returns ids and scores; the post bodies are hydrated from a cache or the post store, so the index stays small.

## High-level design

1. A post is written to the primary store.
2. The change is published to a [[distributed-log]] as a `post.created` event.
3. An indexer consumes the log and writes a document to the [[search-index]].
4. The index is sharded by post id, so writes spread and reads fan out.
5. A query parses, routes to shards, merges, ranks, and returns ids.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The index is derived and fed from the log, never written by the application directly, so the primary store stays the single source of truth and the index can be rebuilt by replaying the log. This is [[cqrs]] in one direction: the write model is the post store, and the read model is the search index, kept in sync by events. Sharding spreads the index, and a replica per shard keeps a search alive when a node dies. The failure that bites is dual-writing: if the app writes the store and the index in one request, a failure between them leaves the index wrong with no way to notice.
