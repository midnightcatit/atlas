---
title: How an OLAP warehouse works
last_reviewed: 2026-12-16
references:
  - Snowflake documentation, docs.snowflake.com
  - ClickHouse documentation, clickhouse.com/docs
  - Google BigQuery documentation, cloud.google.com/bigquery/docs
---

An [[OLAP warehouse]] stores data by column and is built for a query that scans a huge amount and returns a small aggregate. That is the opposite of a transaction, so it answers revenue by region by month over five years in seconds where a row store would choke.

:::plain[In plain terms]
An OLAP warehouse is built to read a lot of data and return a small summary, like a total over millions of rows. It stores data in a way that makes those big scans fast.
:::

## Requirements

### Above the line

- Scan and aggregate over all history.
- Read only the columns a query needs.
- Scale throughput across workers.

### Below the line

- Compress each column tightly.
- Prune whole ranges by sort order.
- Keep a heavy query from starving others.

## Core entities

- **Column:** one field's values, stored together.
- **Partition:** a time or key range of the data.
- **File:** an immutable, sorted block on storage.
- **Scan worker:** one parallel reader and aggregator.
- **Rollup:** a pre-aggregated table for a common query.

## API

The interface is [[SQL]], but the planner reads the physical layout, so the same query can cost very differently.

```text
SELECT region, sum(total)
FROM orders
WHERE day >= '2026-01-01'
GROUP BY region
```

## High-level design

1. The client sends a SELECT.
2. The engine plans the query and prunes partitions.
3. It reads only the needed columns.
4. Scan workers aggregate in parallel.
5. The engine merges the partial results and returns.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The columnar layout is the design: a query touches only the columns it names, and a column of similar values compresses far better than a row, so the scan reads a fraction of the bytes. Sorted and partitioned files let the planner skip whole ranges, so the physical layout decides the cost more than the SQL does. The parts that bite are an unbounded scan and a bad join key: a query with no date filter reads everything, and a join on a high-[[cardinality]] column shuffles enormous data between workers and can saturate the cluster for everyone. Partition by time and cluster by the filter columns.

## Check yourself

:::check[Why does the physical layout decide a query's cost more than the SQL?]
A columnar store reads only the columns a query names, and sorted and partitioned files let the planner skip whole ranges. A query with no date filter reads everything, so partition by time and cluster by the filter columns.
:::
