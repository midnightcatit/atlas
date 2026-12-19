---
title: How a vector database works
last_reviewed: 2026-12-16
references:
  - Milvus documentation, milvus.io/docs
  - Malkov and Yashunin, "Efficient and robust approximate nearest neighbor search using HNSW", 2018
  - pgvector documentation, github.com/pgvector/pgvector
---

A [[vector database]] stores embeddings, a list of numbers that stands for a meaning, and answers which stored vectors are nearest to a query. That is the retrieval step behind semantic search, recommendation, and a retrieval-augmented model, where a keyword match would miss a paraphrase.

:::hurry[In a hurry]
A vector database stores embeddings, a list of numbers that stands for a meaning, and answers which stored vectors are nearest to a query. That is the retrieval step behind semantic search, recommendation, and a retrieval-augmented model, where a keyword match would miss a paraphrase. The approximate index is the design: an exact search compares the query to every vector, so the store walks a graph or probes clusters and accepts a small chance of missing a true neighbour, which is what keeps the answer fast over millions of vectors. That chance is the recall dial, and it must be measured against an exact search, or the model downstream quietly gets worse. Two things bite. A metadata filter applied after the search can filter away every candidate, so the index has to handle the filter, and a new [[embedding]] model changes the vectors, so the whole set must be re-embedded and re-indexed.
:::

:::plain[In plain terms]
A vector database stores items as lists of numbers and finds the ones closest to a query. It is how a search finds "a top like this" even when the words are different.
:::

## Requirements

### Above the line

- Store a vector and its metadata.
- Find the nearest vectors to a query.
- Return a ranked list fast.

### Below the line

- Trade a little recall for speed.
- Filter by metadata without starving the result.
- Re-index when the [[embedding]] model changes.

## Core entities

- **Embedding:** a vector that stands for one item.
- **Distance:** cosine or dot product between two vectors.
- **Index:** the structure that finds near neighbours.
- **Recall:** the fraction of true neighbours found.
- **Payload:** the metadata stored with a vector.

## API

The interface takes a query vector, a count, and often a filter, and returns the nearest ids.

```text
search(vector, k=10, filter={ lang: "en" })
-> [ { id: 42, score: 0.91 }, ... ]
upsert(id, vector, payload)
```

## High-level design

1. The client sends a query vector and a count k.
2. The query service walks the index for candidates.
3. The index returns the nearest ids by distance.
4. The service fetches the payload for those ids.
5. The result is a ranked list, filtered and returned.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a library where every book is stored not by its title but by what it is about, written as a list of numbers. To find books like the one you have, you compare number lists and pull the closest matches. Two books about the same idea end up close together even if they share no words, which is the whole point. That is a vector database: it finds the nearest things by meaning rather than by spelling.

The first idea is that comparing against everything is too slow. With millions of items you cannot check each one, so the database keeps a clever map of the items and travels through it, checking only a small part. It might occasionally miss a truly close neighbour, and that small miss rate is a dial you set: turn it up and answers come faster but miss more.

The second idea is that the dial must be watched. If the map misses too often, the results handed to whatever uses them quietly get worse, and nothing crashes to tell you. So the miss rate is measured against a full, slow search, the way you would double-check a shortcut occasionally.

The third idea is filtering. Often you want the closest items that also match a condition, like a language. If you find the closest first and filter after, you might filter them all away and get nothing. So the map itself has to honor the filter while searching.

The last idea is change. The numbers come from a model, and when that model is replaced, every list of numbers changes, so the whole map has to be rebuilt, not patched. The one idea: search by meaning through a clever map, watch the miss rate, filter inside the search, and rebuild when the model changes.
:::

The approximate index is the design: an exact search compares the query to every vector, so the store walks a graph (HNSW) or probes clusters (IVF) and accepts a small chance of missing a true neighbour. That chance is the recall dial, and it must be measured against an exact search, or the model downstream quietly gets worse. The parts that bite are filtering and drift: a metadata filter applied after the search can filter away every candidate, so the index must handle the filter, and a new embedding model changes the vectors, so it means a re-embed and a re-index of the whole set.

## Check yourself

:::check[Why must the recall of an approximate index be measured against an exact search?]
The index walks a graph or probes clusters and accepts a small chance of missing a true neighbour. That chance is the recall dial, and left unmeasured the model downstream quietly gets worse. A metadata filter must be handled by the index, or it can filter away every candidate.
:::
