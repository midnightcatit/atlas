---
title: How a distributed log works
last_reviewed: 2026-12-16
references:
  - Jay Kreps, "The Log: What every software engineer should know", LinkedIn, 2013
  - Apache Kafka documentation, kafka.apache.org
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[distributed log]] is an append-only sequence of records split into partitions. A producer appends, each record gets an offset, and nothing is removed on read. Many consumers read the same stream at their own pace, keep their own position, and can replay from any offset.

:::plain[In plain terms]
A log only ever appends. A producer writes a record, it stays, and each consumer keeps its own bookmark and reads at its own speed, so reading never deletes the record.
:::

## Requirements

### Above the line

- Append a record durably and give it a position.
- Let many independent consumers read the same records.
- Keep order within a partition.

### Below the line

- Split the stream so throughput scales across brokers.
- Replicate each partition so a broker loss costs no data.
- Retain by time or size, and let a consumer replay.

## Core entities

- **Record:** a key, a value, and a timestamp.
- **Topic:** a named stream, split into partitions.
- **Partition:** an ordered log, the unit of order and parallelism.
- **Offset:** a record's position in a partition.
- **[[Consumer group]]:** readers that split the partitions and share an offset.

## API

A producer appends, a consumer fetches from an offset. The log holds no per-message state for the consumer; the offset is the consumer's own bookkeeping.

```text
produce(topic, key, value)        # append, returns offset
fetch(topic, partition, offset)   # read forward
commit(group, partition, offset)  # save position
```

## High-level design

1. The producer appends a record to a partition, chosen by key.
2. The leader broker appends it and assigns the next offset.
3. Followers copy the partition; a record is committed once enough have it.
4. A consumer fetches from its offset and commits a new one.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The append-only log is the design: records are immutable and retention is time or size, not a delete on read. Partition for throughput and order, and pick the key so load spreads, because one hot partition is served by one broker and read by one consumer per group. Replicate each partition and require an acknowledgement from enough followers before calling a write committed, or a leader loss drops the tail. Consumers own their offset, so a consumer can replay a bad processing run, and a slow consumer lags without blocking the producer.

## Check yourself

:::check[Why does a write commit only after enough replicas acknowledge it?]
A leader loss would otherwise drop the tail of the log, losing writes the caller thought were committed. The acknowledgement setting trades latency for that durability, and the partition key is chosen so load spreads and order matches what the consumer needs.
:::
