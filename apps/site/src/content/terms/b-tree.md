---
tier: working
domain: data
related: [binary search tree, balanced tree, lsm tree, query plan]
last_reviewed: 2026-12-18
---

A balanced, sorted search tree whose nodes are disk pages, so a lookup reads one page per level and a range walks the sorted leaf level.

## In plain terms

:::plain[In plain terms]
A [[B-tree]] keeps sorted keys grouped into nodes, and each node is sized to fit one disk page. Because a node holds hundreds of keys, one read brings back a whole shelf to compare against, and the tree stays shallow. A billion keys might sit only four levels deep, so a lookup costs a few page reads rather than a walk through a billion entries.
:::

## A concrete example

An 8 KB page holds about 400 keys of 20 bytes, which gives a [[fan-out]] of 400. One level covers 400 keys, two levels about 160,000, three about 64 million, and four about 25 billion, so any row in a billion-row table is four page reads away. The upper levels stay in memory, leaving roughly one read to storage per lookup. A range of 100 adjacent rows walks along the sorted leaves and touches two or three pages, where 100 random lookups would touch many more.

## Where you meet it

You meet B-trees in every disk database. PostgreSQL, MySQL's InnoDB, [[SQL]] Server and SQLite all store tables and indexes as B-trees, and a [[query plan]] that says "index scan" is walking one. The shallow, page-sized node is why a lookup by [[primary key]] is fast while a full table scan is not. Write-heavy stores often trade it for an [[lsm tree]], which is why the two are compared so often.

## Related terms

- [[binary search tree]]
- [[balanced tree]]
- [[lsm tree]]
- [[query plan]]

## Used in

- [LSM tree versus B-tree](/design/lsm-vs-btree)
- [43 Databases and data modeling](/software/databases)
