---
tier: working
domain: data
related: [key-value store, partition, lsm tree, distributed log]
last_reviewed: 2026-12-18
---

A store that spreads a huge table across many machines by key, built for enormous write volume and range scans.

## In plain terms

:::plain[In plain terms]
A [[wide-column store]] holds a table so large it must be spread across many machines. Rows are grouped by a key, and everything under one key lives together on one machine, which makes reads and writes of a key fast and local. The columns can vary from row to row and there can be very many, which is what the name describes. It is built for huge write volumes and scans over a range of keys.
:::

## A concrete example

A store keeps a billion users' activity, keyed by user id and ordered by time within each key. Writing a new event appends to the user's row on whichever machine owns that key, so writes scale with the number of machines. Reading one user's last 100 events is a single range scan on one machine. A query across all users must visit every machine, which is why these stores are poor at ad hoc analytics.

## Where you meet it

You meet wide-column stores in Cassandra, HBase, Google Bigtable and ScyllaDB. They suit time series, messaging history and large-scale logging, where writes are heavy and access is by key. Choosing a good partition key is the whole game, because it decides how the load spreads and which reads stay local.

## Related terms

- [[key-value store]]
- [[partition]]
- [[lsm tree]]
- [[distributed log]]

## Used in

- [Design a chat service](/design/chat)
- [Managed data stores](/cloud/managed-data)
