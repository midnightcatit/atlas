---
tier: working
domain: data
kind: service
related: [olap warehouse, materialized view, query plan, relational database]
last_reviewed: 2026-12-18
---

A columnar store built for wide scans and aggregations over history, fast at summing and slow at fetching one row.

## In plain terms

:::plain[In plain terms]
A warehouse keeps history in columns rather than rows, so a query that sums one field over billions of rows reads only that one column and skips the rest. That is the opposite of a system built for transactions, which fetches whole rows by key. It is slow at grabbing a single record and fast at scanning a range, which is exactly the shape of an analytics question.
:::

## A concrete example

On a trillion-row table, `SUM(revenue)` over last month might touch one column of a hundred million rows. Stored in columns, the machine can scan that column at several gigabytes a second and return in a second or two, reading almost nothing else. A row store would have to read every field of every row, many times the data, and take far longer. The cost is paid on the write side, where loading is done in large batches.

## Where you meet it

You meet warehouses in BigQuery, Snowflake, Amazon Redshift and ClickHouse, sitting behind dashboards and reports. A batch pipeline loads data into them overnight, and analysts query history that would be far too large to keep in a normal database. The warehouse pairs with the transactional database next to it: one takes the fast writes, the other holds the long history for scanning and summing.

## Related terms

- [[olap warehouse]]
- [[materialized view]]
- [[query plan]]
- [[relational database]]

## Used in

- [Design an ad click aggregator](/design/ad-click-aggregator)
- [Design an analytics pipeline and warehouse](/design/analytics-pipeline)
- [52 Managed data stores](/cloud/managed-data)
