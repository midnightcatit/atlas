---
title: Design post search
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Elasticsearch Documentation, "Near real-time search", 2024
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

Post search indexes a stream of posts and searches them with filters and ranking. It differs from web search in the input: the documents are not crawled, they arrive as a live stream, and the index must reflect a post within seconds of it being written. The design is a stream feeding an index, with the write path and the read path kept apart.

:::hurry[In a hurry]
Post search indexes a stream of posts and searches them with filters and ranking. It differs from web search in the input: the documents are not crawled, they arrive as a live stream, and the index must reflect a post within seconds of it being written. The design is a stream feeding an index, with the write path and the read path kept apart. The application never writes the index directly. It writes the post and an [[outbox]] event in one transaction, a relay publishes the event to the log, and an indexer consumes the log to build the [[search index]], so the primary store stays the single source of truth and the index can be rebuilt by replaying the log. That is [[CQRS]] in one direction: the write model is the post store and the read model is the index. The failure that bites is dual-writing: if the app writes the store and the index in one request, a failure between them leaves the index wrong with no way to notice.
:::

:::plain[In plain terms]
New posts arrive constantly, and people search them right away. The search engine keeps a lookup table of words to posts, and it updates that table as posts are written. The index is fed from the same stream the rest of the app uses, so nothing has to write to two places at once.
:::

## Requirements

- Index each new post within seconds of it being written.
- Search by text, with filters such as author, time, and hashtag.
- Rank by relevance and recency.
- Keep the index fresh as posts are edited or deleted.
- Serve a search read from the index and a cache, without reading the primary post store.

Below the line: typo tolerance, phrase search, and personalization. The index is a derived store, so it can be rebuilt from the log at any time. Freshness of a few seconds is fine; a search that misses the last second is invisible.

## Core entities

- **Post:** the document indexed, with text and metadata.
- **Document id:** the post id, the key of the index entry.
- **Index shard:** a slice of the [[inverted index]], the unit of scale.
- **Query:** the parsed search, with text and filters.

## API

```http
GET /v1/search/posts?q=launch&author=u_2&since=...
```

```json
{ "results": [ { "post_id": "p_9", "score": 8.1 } ] }
```

The query carries text and filters. The index returns ids, scores, and the display fields a result needs, so the search path never reads the post store.

## High-level design

1. A post is written to the primary store, and an [[outbox]] event in the same transaction.
2. A relay publishes the outbox event to a [[distributed log]] as a `post.created`, `post.updated`, or `post.deleted` event.
3. An indexer consumes the log and writes, updates, or removes the document in the [[search index]].
4. The index is sharded by post id, so writes spread and reads fan out.
5. A query parses, routes to shards, merges, ranks, and returns ids.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a library that adds new books every second and has to let people search them immediately. The librarian cannot put every new book on the shelves by hand while also answering questions; that would be two jobs fighting each other. So the librarian keeps the books in a back room, the real copies, and a helper reads each new book as it arrives and writes its title and words into a separate card catalogue. People search the cards, and the cards are always a few seconds behind the room. That is post search: a live stream feeding an index.

The first idea is that the catalogue is a copy, not the truth. The real books stay in the back room, and the cards are made from them. If the cards ever get wrong, you can throw them away and rebuild them from the room, because the room is the source of truth and every arrival was written down.

The second idea is that the news arrives through one door. When a book is added, the record of the book and the notice to build a card are written in the same step. That way the process cannot add a book and then die before telling anyone to catalogue it, which would leave a book that can never be found.

The third idea is to avoid writing two places at once. The tempting plan is to have the person adding a book also add the card. But if they add the book and the write of the card fails, the catalogue is silently wrong and nothing notices. So the app writes only the source of truth and the notice, and a separate reader makes the cards from the notice stream. The one idea: keep the real copy in one place, build the searchable copy from a stream of notices, and never let one request write both.
:::

The index is derived and fed from the log, never written by the application directly, so the primary store stays the single source of truth and the index can be rebuilt by replaying the log. This is [[CQRS]] in one direction: the write model is the post store, and the read model is the search index, kept in sync by events. The event is written with the post in one outbox transaction, so a crash cannot leave a post with no event to index. The failure that bites is dual-writing: if the app writes the store and the index in one request, a failure between them leaves the index wrong with no way to notice.

## Check yourself

:::check[Why is the search index fed from the log rather than written by the app?]
Dual-writing the store and the index in one request leaves the index wrong if a failure lands between them. The event goes in the same outbox transaction as the post, so the primary store stays the source of truth and the index is rebuilt by replay.
:::
