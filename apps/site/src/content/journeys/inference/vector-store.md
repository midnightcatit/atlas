---
title: The vector store
last_reviewed: 2026-12-01
references:
  - Johnson, Douze, and Jégou, Billion-scale similarity search with GPUs (FAISS)
  - HNSW: Efficient and robust approximate nearest neighbor search
---

A [[vector store]] retrieves the text most relevant to a prompt, so the model can be shown it. It is a database, but the query is different from any you have met: instead of matching a key, it finds the nearest point in a high-dimensional space, approximately, and fast. Get this wrong and the model is handed the wrong context; get it slow and it becomes the latency floor of the whole request.

:::plain[In plain terms]
A vector store turns each piece of text into a long list of numbers (an [[embedding]]) that captures its meaning, and stores them. To find relevant text for a prompt, it turns the prompt into numbers too and asks: which stored vectors are closest? Close in this space means similar in meaning, so the answer is the text worth showing the model.
:::

## The data model

- A **vector**: a few hundred to a few thousand floats, one per document chunk.
- A **payload**: the source text, an id, and metadata, returned alongside the vector.
- An **index**: the structure that makes nearby-vector lookup fast, built over the vectors.

The hard part is the index, because comparing the query to every vector is linear and too slow past a few million points.

## The API

```
POST /collections/:c/points     upsert { id, vector, payload }
POST /collections/:c/search     { vector, k, filter } -> top-k points
DELETE /collections/:c/points/:id
```

The `filter` is what makes it practical: retrieve the nearest vectors that also match a tenant, a date, or a tag. Filters and nearest-neighbour search fight each other, and how an engine resolves that is the difference between one product and another.

## How the search is fast

Exact [[nearest neighbour]] is a full scan. Real systems use **approximate** search, and trade a little recall for a lot of speed:

- **HNSW.** A navigable small-world graph: a greedy walk toward the query, very fast, memory-heavy, the common default.
- **IVF.** Cluster the vectors and search only the nearest clusters, trading recall for speed.
- **Quantization.** Compress the vectors (product quantization) so more of the index fits in memory, at a small accuracy loss.

None is exact, and the knob is the recall-versus-latency trade.

## Scaling and failure

- **Memory.** The index lives in RAM, so it is expensive and must be sharded by tenant or by key.
- **Reindexing.** Changing the embedding model means rebuilding every vector, because an old and new embedding are not comparable.
- **Staleness.** A document updated in the source must be re-embedded and upserted, or the model retrieves the old text.

## Where the time goes

A search over a well-built index is single-digit milliseconds, ten in the journey, and it is network plus memory bandwidth, not arithmetic. It is a nearest-neighbour problem, which is the same cache-and-[[simd]] work as any other, in module 21, wearing a machine-learning hat. The embeddings themselves are produced by the [[GPU]], which is the next drill-down.
