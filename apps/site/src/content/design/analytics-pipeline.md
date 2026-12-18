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
