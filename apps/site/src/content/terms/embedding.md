---
tier: working
domain: machine learning
kind: concept
related: [vector database, vector store, nearest neighbour, rag]
last_reviewed: 2026-12-18
---

A list of numbers that stands for a piece of text, image, or item, placed so similar things land close together.

## In plain terms

:::plain[In plain terms]
An [[embedding]] is a list of numbers that stands for a piece of content, a sentence, an image, or a product. Two things that mean something similar get lists that sit close together, so "similar" becomes a distance you can measure and sort. The model that produces the lists is trained so that closeness in the numbers tracks closeness in meaning, not spelling.
:::

## A concrete example

A sentence might become a list of 768 numbers. Two ways of saying the same thing score a cosine similarity near 0.9, while an unrelated sentence scores near 0.1. To search, you embed the query and find the stored vectors closest to it, which a [[vector database]] can do over a billion vectors in milliseconds. That is how a semantic search returns a page about "car repair" when you typed "fixing my car".

## Where you meet it

You meet embeddings behind semantic search, recommendations, and the retrieval step of a chat assistant, where [[rag|retrieval-augmented generation]] fetches relevant passages by embedding both the question and the documents. Libraries like FAISS and pgvector, and services like Pinecone, store and search them. The same idea powers image search and product similarity: anything that can be turned into a list of numbers can be compared this way.

## Related terms

- [[vector database]]
- [[vector store]]
- [[nearest neighbour]]
- [[rag]]

## Used in

- [Design a search service](/design/search)
- [B2B SaaS: a click in a web app: Search](/journeys/saas/search)
