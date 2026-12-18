---
tier: working
domain: machine learning
related: [search index, tensor, simd]
last_reviewed: 2026-12-18
---

A database of embeddings that finds the nearest vectors to a query, used to retrieve context for a model.

## In plain terms

:::plain[In plain terms]
A [[vector store]] keeps lists of numbers, called embeddings, that stand for text, images or other items in a way that similar items end up close together. Given a query [[embedding]] the store finds the stored ones nearest to it. That is how a system retrieves the passages most relevant to a question before handing them to a language model, a step often called retrieval-augmented generation.
:::

## A concrete example

A support site turns each help article into a vector of, say, 768 numbers and stores it. A user's question becomes a vector the same length, and the store returns the ten articles whose vectors are closest by cosine similarity. Those ten passages go into the model's prompt, which answers from them rather than from memory. A hundred thousand articles are searched in milliseconds using an approximate nearest-neighbour index.

## Where you meet it

You meet vector stores in retrieval-augmented generation and semantic search: Pinecone, Weaviate, Milvus, Qdrant, and the vector support now built into PostgreSQL through pgvector, plus [[Redis]] and Elasticsearch. Frameworks such as LangChain and LlamaIndex call them. They are usually paired with an embedding model that turns text into vectors.

## Related terms

- [[search index]]
- [[tensor]]
- [[simd]]

## Used in

- [Design a recommendation system](/design/recommendation)
- [AI: a prompt to a token](/journeys/inference)
