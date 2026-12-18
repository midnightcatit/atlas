---
title: Design a distributed message queue
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Apache Kafka Documentation, "Design", 2024
  - Amazon, "Amazon SQS", AWS Documentation, 2024
---

A distributed [[message queue]] stores an ordered, durable stream of records that many consumers read independently. It is the buffer that lets a producer and a consumer move at different speeds, and it is where the guarantees live: how many times a message is delivered, in what order, and what happens when a consumer dies mid-read.

:::plain[In plain terms]
A queue lets one service hand work to another without waiting. The producer appends messages to a log; consumers read them at their own pace and remember where they got to. Because the log is on disk and split into parts, it survives crashes, holds a burst, and lets many readers share the same stream.
:::

## Requirements

- Append a record durably and return an offset.
- Let many consumers read independently, each at its own position.
- Preserve order within a partition.
- Replay from any offset still inside the retention window, so a consumer can reprocess.
- Retain records for a configured time or size.

Below the line: [[exactly-once]] delivery, transactions across partitions, and a schema registry. Delivery is [[at-least-once]] by default, so the consumer is responsible for deduplication. Order is per partition, not global.

## Core entities

- **Topic:** a named stream, split into partitions.
- **Partition:** an ordered append-only log, the unit of ordering and scale.
- **Record:** a message with a key, a value, and an offset.
- **Offset:** the position of a record in a partition, the reader's cursor.
- **[[Consumer group]]:** a set of readers that share the partitions of a topic.

## API

```text
produce(topic, key, value) -> offset
consume(topic, partition, offset) -> record
commit(group, topic, partition, offset)
```

```text
POST /topics/{topic}/messages   { "key": "u_42", "value": "..." }
GET  /topics/{topic}/messages?partition=3&offset=9182
```

The key decides the partition, so records with the same key keep their order. The commit advances the group's offset once a batch is processed.

## High-level design

1. A producer appends to a partition chosen by hash of the key.
2. The broker writes the record to a segment file and fsyncs.
3. It replicates the record to the follower brokers.
4. Once the required replicas acknowledge, the broker returns the offset to the producer.
5. Consumers in a group each own a subset of partitions and track their offsets.
6. A new consumer triggers a rebalance that moves partitions to balance the load.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The log is the design: an append-only, segmented file per partition, with an index from offset to byte position, so a read is a seek. Order is cheap within a partition and impossible across them, so the key is chosen to match the ordering the consumer needs. Replication gives durability, and the acknowledgment setting trades latency against the chance of a lost write. The failure that bites is the consumer that dies after processing a batch but before committing its offset: on restart it reprocesses, so the consumer must be [[idempotent]]. A consumer that stops committing falls behind, and retention removes old records, so its offset can slip past the oldest retained one and the group must reset to resume.

## Check yourself

:::check[Why must a consumer be idempotent?]
A consumer that dies after processing a batch but before committing its offset reprocesses on restart. Since the offset is owned by the consumer, replay is normal, so the effect must be safe to apply twice, and retention can make an old offset slip past the oldest kept record.
:::
