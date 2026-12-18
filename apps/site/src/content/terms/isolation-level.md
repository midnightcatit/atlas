---
tier: working
domain: data
kind: concept
related: [mvcc, acid, linearizability, transaction]
last_reviewed: 2026-12-18
---

How much one transaction is shielded from another running at the same time, trading some correctness anomalies for concurrency.

## In plain terms

:::plain[In plain terms]
An [[isolation level]] says how much one transaction is shielded from others running at the same moment. The stronger the level, the more it behaves as if each transaction ran alone, and the more work the database does to keep them apart. The weaker the level, the more they overlap and the faster they go, at the cost of certain anomalies a careful reader might see.
:::

## A concrete example

The standard levels run from read uncommitted, which can see another transaction's unfinished changes, up to serializable, which makes the outcome match some order of running them one at a time. Read committed, the common default, cannot see uncommitted data but can let the same row read twice give different answers. A database supports the stronger levels with [[mvcc|MVCC]], keeping old versions of rows so readers and writers do not block each other, which is what makes the trade affordable.

## Where you meet it

You meet isolation levels when you begin a transaction and pick one, in Postgres, MySQL, [[SQL]] Server and the distributed stores that copy their interfaces. The choice is a dial between correctness and speed, and picking it means knowing which anomaly you can tolerate: a report that sees a slightly stale total is fine, a transfer that double-spends is not. The levels are the practical face of the [[acid|ACID]] guarantee, the place where its isolation promise is finally spelled out.

## Related terms

- [[mvcc]]
- [[acid]]
- [[linearizability]]
- [[transaction]]

## Used in

- [Transactions and isolation](/design/transactions)
- [43 Databases and data modeling](/software/databases)
