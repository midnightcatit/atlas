---
tier: working
domain: data
related: [data warehouse, olap warehouse, object storage, relational database]
last_reviewed: 2026-12-18
---

A database built for large analytical scans over history, such as Snowflake or BigQuery, separate from the row-store that runs the app.

## In plain terms

:::plain[In plain terms]
A [[data warehouse|data warehouse]] is a database built to answer analytical questions over large amounts of history: totals, trends and joins across millions or billions of rows. It stores data in a column-oriented form and reads whole columns at once, which suits scans far better than the row-by-row lookups an application database does. It is usually kept separate from the database that runs the app, fed by a pipeline.
:::

## A concrete example

A retail company copies its orders into a warehouse nightly. An analyst runs a query totalling sales by region over five years, scanning hundreds of millions of rows. On the application's row-store that query would lock up the database; on the column store it finishes in a few seconds because it reads only the columns it needs and skips the rest. Modern warehouses such as Snowflake and BigQuery separate storage from compute and bill by the query.

## Where you meet it

You meet warehouses in analytics: Snowflake, Google BigQuery, Amazon Redshift, and Databricks. A separate idea, the data lake, holds raw files in [[object storage]], and the lakehouse combines the two. Data moves from the app database to the warehouse through tools such as Fivetran, Airbyte or dbt.

## Related terms

- [[data warehouse]]
- [[olap warehouse]]
- [[object storage]]
- [[relational database]]

## Used in

- [B2B SaaS: a click in a web app](/journeys/saas)
- [Quant: a tick, end to end](/journeys/quant)
