---
tier: working
domain: data
related: [consistent hashing, document store, relational database, distributed cache]
last_reviewed: 2026-12-18
---

A store that holds one value under one key and answers lookups by key, with no schema and no joins.

## In plain terms

:::plain[In plain terms]
A [[key-value store]] holds one value under one key and answers a lookup by that key. You put a value in, you ask for it back by its name, and that is the whole interface. There is no schema to declare and no joins across records, which makes it simple and fast, and it leaves the meaning of the value entirely to the application.
:::

## A concrete example

[[Redis]] holds a string under a key and returns it in under a millisecond; DynamoDB holds a document under a key and answers a read in single-digit milliseconds. Because there are no joins, the store can spread keys across many machines, and a technique like [[consistent hashing]] decides which machine owns which key, so the cluster can grow or shrink without moving everything. The lookup is fast because it is one hop to one place, not a query across many tables.

## Where you meet it

You meet key-value stores in caches and session stores in front of a database, in the storage behind a [[feature store]], and in the large distributed databases that power shopping carts and user profiles at scale. Redis, DynamoDB and Cassandra are common examples. They shine when the access is a lookup by a known key, and they are a poor fit when the question needs a join or a scan, which is where a [[relational database]] still wins.

## Related terms

- [[consistent hashing]]
- [[document store]]
- [[relational database]]
- [[distributed cache]]

## Used in

- [Design an e-commerce storefront](/design/storefront)
- [Design an object store](/design/object-store)
- [43 Databases and data modeling](/software/databases)
- [52 Managed data stores](/cloud/managed-data)
