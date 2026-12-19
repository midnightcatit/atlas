---
title: Design an analytics pipeline and warehouse
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Ralph Kimball and Margy Ross, The Data Warehouse Toolkit, Wiley, 2013
  - Dean and Ghemawat, "MapReduce", OSDI, 2004
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
---

An analytics pipeline ingests events and answers analytical queries over all history. It is the opposite of a transactional store: the writes are a firehose of events, the reads are wide scans, and the questions are over months of data.

:::hurry[In a hurry]
An analytics pipeline ingests a firehose of events and answers wide analytical queries over all history. It is the opposite of a transactional store: the writes are constant, the reads are large scans over months of data, and the questions are aggregates. Events are landed as raw files in an [[object storage]], and a [[batch engine]] reads those files to build modeled tables in a [[data warehouse]] that is columnar and partitioned by date, so a query reads only the columns and partitions it names. The raw events stay the source of truth, so a bad model change or a new schema is a replay over the landing zone and not a loss. The pipeline is batch-first for that reason, with a small streaming layer for the few tables that must be fresh. The failure that bites is schema drift: events gain fields and change shape, and the model is rebuilt from the raw records. The trade-off is freshness for safety. Reports can lag by minutes, but no event is dropped.
:::

:::plain[In plain terms]
Every action in an app is logged as an event, and later someone asks a big question: how many people did this last month. The system collects the events, tidies them into a shape that is easy to summarize, and answers by scanning a lot of data fast. It is built for reading history.
:::

## Requirements

- Ingest a high-volume stream of events durably.
- Store all history cheaply.
- Answer aggregations over large ranges fast.
- Keep the model queryable as the schema evolves.
- Rebuild the model when the logic changes.

Below the line: near-real-time dashboards, data quality checks, and lineage. The pipeline is batch-first, with a streaming layer for freshness. Queries are read-heavy and tolerate minutes of latency; the ingest cannot drop events.

## Core entities

- **Event:** a raw record, the immutable input.
- **Table:** a modeled dataset, shaped for queries.
- **Partition:** a slice of a table by date, the unit scanned.
- **Query:** an aggregation over one or more tables.

## API

```text
ingest(event_stream) -> landed files
query(sql) -> result set
```

```sql
SELECT country, count(*) FROM events
WHERE day BETWEEN '2026-01-01' AND '2026-01-31' GROUP BY country;
```

Events land as files; queries run over the modeled tables, scanning only the partitions the range needs.

## High-level design


:::beginner[Like I'm new]
An analytics pipeline answers big questions about the past: how many people did something last month, how often, from where. The data arrives constantly as a stream of small events, and the answers are wide reads across a long history, so this is not the store you would use for a single fast lookup.

The way to hold it is to keep the raw events and build the answers from them. Every event is written down and kept, exactly as it arrived, in cheap [[file storage]]. A large offline job then reads those files and arranges the data into tables that are easy to summarize, and those tables live in a warehouse built for wide reads. It stores each column together and splits the data by date, so a query for one month touches only that month's columns and skips the rest.

Why keep the raw events at all? Because the shape of the data drifts. New fields appear, old ones change, and a rule for building a table can turn out wrong. If the raw events are kept, the fix is simply to run the build again over the same files, which is safe and repeatable. If only the tidy tables were kept, a bad change could lose the detail for good.

Think of a library that keeps every receipt and, separately, a set of neat ledgers built from them. When the ledger format changes, the clerks go back to the receipts and rewrite the ledgers. The one idea to carry: keep the raw, derive the tidy, and make a rebuild a replay.
:::
1. Events are published to a [[distributed log]] and landed as files in an [[object storage]].
2. A [[batch engine]] reads the landed files and builds modeled tables.
3. The tables are stored in a [[data warehouse]], columnar and partitioned by date.
4. A query engine scans only the partitions in range.
5. A streaming layer updates a small set of tables for freshness.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The warehouse is columnar and partitioned, which is what makes a wide scan cheap: only the columns and date partitions a query names are read, and compression is high because a column holds one type. The pipeline is batch-first because a rebuild is a replay over landed files, and the model is derived, never the source of truth. A streaming layer feeds the few tables that need to be fresh, accepting that those are approximate until the batch catches up. The failure that bites is schema drift: events gain fields and change shape, so the landing zone keeps raw events and the model is rebuilt from them, and a bad model change is a replay, not a data loss.

## Check yourself

:::check[Why is the warehouse model derived from landed raw events rather than treated as the source of truth?]
So a schema change or a bad model change is a replay over the raw events, not a data loss. The landing zone keeps every raw event, and the model is rebuilt from it, while the columnar layout and date partitions keep the scans cheap.
:::
