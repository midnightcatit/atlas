---
title: How a distributed log works
last_reviewed: 2026-12-16
references:
  - Jay Kreps, "The Log: What every software engineer should know", LinkedIn, 2013
  - Apache Kafka documentation, kafka.apache.org
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[distributed log]] is an append-only sequence of records split into partitions. A producer appends, each record gets an offset, and nothing is removed on read. Many consumers read the same stream at their own pace, keep their own position, and can replay from any offset.

:::hurry[In a hurry]
A distributed log is an append-only, partitioned stream that many consumers read independently and can replay from any offset. A producer appends a record, the record gets an offset, and it stays there: reading does not remove it, so retention is a policy and a record is immutable. A topic is split into partitions, each an ordered log, so throughput scales with the partition count and order holds only within a partition. Each partition has a leader and followers, and a [[consumer group]] splits the partitions among its members, each tracking where it has read by offset. The failure that bites is a rebalance and skew: a slow consumer stops fetching, falls off the group, and triggers a rebalance that stalls every partition, and one hot partition caps the topic because a group allows at most one reader per partition. So the partition key is chosen for spread, the fetch is sized for the handler, and retention is capped.
:::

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


:::beginner[Like I'm new]
A distributed log is a shared, never-ending list of records that many programs can read at their own speed. A producer adds a record to the end and it stays there, so a reader can go back and read old records again, or start from the beginning. That is different from a queue that deletes each item once it is read.

The way it scales is by splitting the list into several separate lists, called partitions. Each partition is in order on its own, and different partitions can be read and written at the same time, so the more partitions there are, the more work can happen at once. One important consequence is that order is guaranteed only inside a partition, not across the whole stream, so a record is sent to a partition by a key when order matters for that key. Each partition is copied to a few machines so losing one does not lose records, and a group of readers shares the partitions between them, each keeping a note of how far it has read.

The thing that hurts is uneven work. If one partition gets far more traffic than the others, the single reader on it falls behind and drags the whole group. And if a reader stops for too long, the group reshuffles who reads what, which briefly stalls everyone. Think of a newspaper archive split into many volumes that people can read in parallel, each keeping a bookmark. The one idea to carry: append and keep, split for scale, and choose the key so the work spreads.
:::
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
