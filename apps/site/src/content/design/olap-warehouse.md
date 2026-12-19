---
title: How an OLAP warehouse works
last_reviewed: 2026-12-16
references:
  - Snowflake documentation, docs.snowflake.com
  - ClickHouse documentation, clickhouse.com/docs
  - Google BigQuery documentation, cloud.google.com/bigquery/docs
---

An [[OLAP warehouse]] stores data by column and is built for a query that scans a huge amount and returns a small aggregate. That is the opposite of a transaction, so it answers revenue by region by month over five years in seconds where a row store would choke.

:::hurry[In a hurry]
An OLAP warehouse keeps data by column, not by row, and answers a query that scans a huge amount and returns a small aggregate. That is the opposite of a transaction, so it can total five years of revenue by region and month in seconds where a row store would choke. The columnar layout is the design: a query reads only the columns it names, and a run of similar values compresses far better than rows do, so a scan touches a fraction of the bytes on disk. Because the files are sorted and split into partitions, the planner can skip whole ranges, and that physical arrangement decides the cost far more than [[SQL]] does. Two things bite. A query with no date filter reads everything, and a join on a high-[[cardinality]] key shuffles enormous data between workers and can saturate the cluster for everyone. So the table is partitioned by time and grouped by the columns people filter on.
:::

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

:::beginner[Like I'm new]
Imagine a library that has to answer questions like how many books were borrowed from each branch in each month last year. If the books were piled by shelf and each shelf mixed every branch and month, the librarian would read every book to count. But if all the books from one month sat together, and within that only the borrow date and the branch were written on a thin strip, the count would be quick. That is an OLAP warehouse: data laid out so a big count is fast.

The first idea is storing by column. Normal records keep a whole row together, as a shop might file a form with every field on it. A warehouse instead keeps all the values of one field together, so a question that needs only two fields reads only those two and skips the rest. The bonus is that like values sit side by side, which compresses well, so the same data takes far less space and moves faster.

The second idea is order. Because the data is sorted and split into ranges, the librarian can skip whole shelves that cannot match the question, like ignoring every month except the ones asked about. That is why the same query can be cheap or ruinous depending on how the data is arranged, and why the arrangement matters more than the wording of the question.

The two things that hurt are a question with no range on it, which forces a read of everything, and a join on a field with a different value almost every time, which makes the workers shuffle a mountain of data and can slow the whole warehouse. So the data is split by time and grouped by the fields people filter on. The one idea: store by column, sort and split the data so whole ranges can be skipped, and keep the filters tight.
:::

The columnar layout is the design: a query touches only the columns it names, and a column of similar values compresses far better than a row, so the scan reads a fraction of the bytes. Sorted and partitioned files let the planner skip whole ranges, so the physical layout decides the cost more than the SQL does. The parts that bite are an unbounded scan and a bad join key: a query with no date filter reads everything, and a join on a high-[[cardinality]] column shuffles enormous data between workers and can saturate the cluster for everyone. Partition by time and cluster by the filter columns.

## Check yourself

:::check[Why does the physical layout decide a query's cost more than the SQL?]
A columnar store reads only the columns a query names, and sorted and partitioned files let the planner skip whole ranges. A query with no date filter reads everything, so partition by time and cluster by the filter columns.
:::
