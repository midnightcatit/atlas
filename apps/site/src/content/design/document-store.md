---
title: How a document store works
last_reviewed: 2026-12-16
references:
  - MongoDB manual, mongodb.com/docs
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Google Firestore documentation, firebase.google.com/docs
---

A [[document store]] keeps each record as one self-contained document, like JSON, with nested fields and arrays. You read and write the whole document, so the shape can change without a migration and an API object maps to one record.

:::plain[In plain terms]
A document store keeps a whole record in one place, nested fields and all. You save and load the record as a unit, which fits data whose shape keeps changing and avoids joining tables.
:::

## Requirements

### Above the line

- Store a record as one nested document.
- Query by a field without a join.
- Let the shape evolve without a migration.

### Below the line

- Shard by a key with spread.
- Index the fields a query uses.
- Replicate each shard.

## Core entities

- **Document:** one nested record, the unit of read and write.
- **Collection:** a set of documents.
- **Shard key:** the field that picks the shard.
- **Index:** a structure that finds documents by a field.
- **Replica set:** the copies of a shard.

## API

The interface reads and writes documents, and queries by field. There is no join, so a relation is an embed or a second read.

```text
db.users.insertOne({ _id: 42, name: "Ana", tags: ["pro"] })
db.users.find({ tags: "pro" })
db.users.updateOne({ _id: 42 }, { $set: { plan: "paid" } })
```

## High-level design

1. The client reads or writes one document by key.
2. A router hashes the shard key to a shard.
3. The owning node reads or writes the document.
4. An index answers a query on an indexed field.
5. The write replicates to the rest of the replica set.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The document is the unit, and that shapes every choice. Embed what you read together, and keep a reference only when the relation is large or changes on its own. Shard by a key with spread, because a monotonically increasing key puts every insert on the last shard. Index the fields you query, or the store scans every document. Cap the arrays, since a document that grows without bound makes every write to it more expensive, and a document has a size limit. Replicate each shard, so a node loss is a failover and not a loss.

## Check yourself

:::check[Why should a document not grow without bound?]
[[Embedding]] what you read together is fast, but a document that keeps growing makes every write to it more expensive and it has a size limit. Cap the arrays, and keep a reference only when the relation is large or changes on its own.
:::
