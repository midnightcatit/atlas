---
title: How a batch engine works
last_reviewed: 2026-12-16
references:
  - Apache Spark documentation, spark.apache.org
  - Dean and Ghemawat, "MapReduce: Simplified Data Processing on Large Clusters", OSDI, 2004
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[batch engine]] runs a job over a fixed dataset, splits the work into partitions, and runs them in parallel across a cluster. It is the workhorse for backfills, nightly reports, and the tables a warehouse serves, where the input is all history and the result does not need to be live.

:::hurry[In a hurry]
A batch engine runs one job over a fixed dataset, splits the input into partitions, and runs a task per partition in parallel across a cluster. It is the workhorse for nightly reports, backfills, and the tables a warehouse serves, always over all history, never a live query. A job is a graph of stages: filter and map, then a shuffle that regroups records by key, then a reduce or join. Reading and mapping parallelize for free, and the shuffle is the expensive part, because every record moves across the network and onto disk. The key that balances the shuffle decides the runtime, and the failure that bites is one hot key: a single task runs on alone while the rest of the cluster idles. The fixes are to salt the hot key or pre-aggregate it. Treat the [[object store]] as the bottleneck it is, reading fewer larger files in a columnar format, and size a partition to fit in memory. The trade-off is freshness for throughput: a lost task is retried and a finished one is never recomputed, so the job finishes without repeating the work.
:::

:::plain[In plain terms]
A batch engine reads a pile of data at once, breaks it into chunks, and processes the chunks on many machines at the same time. It is for big offline jobs, not for answering a live query.
:::

## Requirements

### Above the line

- Process a bounded dataset of any size.
- Split the work and run it in parallel.
- Survive a worker loss without failing the job.

### Below the line

- Move data between stages when a stage needs a regroup.
- Recompute only what was lost.
- Write the result where the next system reads it.

## Core entities

- **Job:** the graph of stages to run.
- **Stage:** a set of tasks that can run together.
- **Task:** one partition's work on one worker.
- **Shuffle:** the regroup that moves records by key.
- **Partition:** a slice of the input files.

## API

A job is a pipeline of transformations over distributed collections, declared in code and submitted to the cluster.

```text
events.read()
  .filter(...)
  .map(...)
  .groupByKey()
  .reduce(...)
  .write(out)
```

## High-level design


:::beginner[Like I'm new]
A batch engine is built for one kind of job: take a large pile of data that is not changing, do the same work over all of it, and produce a result. Nightly reports, one-off backfills, and the tidy tables a warehouse reads are all this shape. It is not for answering a live question, because it reads everything and takes its time.

The way it goes fast is to break the pile into chunks and run the chunks on many machines at once. Each machine takes one chunk, does its part, and writes a piece of the answer. Some steps need everything grouped the same way, for example a total for each customer, and so between steps the records are shuffled around by a key until all the records for one customer land together. That shuffle is the expensive part, because it moves every record across the network and onto disk, not only the ones you care about.

The thing that breaks a job is an uneven key. If one customer has far more rows than anyone else, one machine gets almost all the work while the others finish and sit idle, and the whole job waits on that one machine. Splitting the hot key into pieces and adding them back up is the usual fix. Think of a group of people sorting a huge bag of mail by postcode: if nearly all the letters go to one town, one sorter holds the whole stack while the rest do nothing. The one idea to carry: spread the work evenly, and watch the shuffle.
:::
1. The coordinator splits the input into partitions.
2. It schedules one task per partition on the workers.
3. Workers read their partition, transform, and write partial output.
4. A shuffle moves records by key between stages, then the next stage runs.
5. A lost task is retried on another worker; the job finishes when all do.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The shuffle is where a batch job lives or dies. Reading and mapping are easy to parallelize, but a group-by or join moves every record across the network and onto disk, so the key that balances the shuffle decides the runtime. One hot key leaves a single task running after the rest finish, so salt the key or pre-aggregate it. Treat the [[object store]] as the bottleneck it is: read fewer, larger files, use a columnar format with compression, and size partitions so a task fits in memory. Retry a lost task, and never recompute a finished one.

## Check yourself

:::check[Why does the key that balances the shuffle decide a batch job's runtime?]
The shuffle moves every record across the network and onto disk, and one hot key leaves a single task running after the rest finish. Salting the key or pre-aggregating it keeps the whole job level, and a finished task is never recomputed.
:::
