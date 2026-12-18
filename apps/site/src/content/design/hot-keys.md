---
title: Hot keys and hot partitions
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 6
  - Amazon DynamoDB documentation, "Partition key design"
  - Google, "Site Reliability Engineering", O'Reilly, 2016
---

A hot key is one key that takes far more traffic than the rest, so whichever shard holds it does all the work. Adding shards does not help, because the key still maps to one of them. The fix is to change the key or copy it, and the first job is to notice it.

:::plain[In plain terms]
In plain terms, a hot key is one key that takes most of the traffic, so the shard that holds it does all the work.
:::

## Requirements

- Keep one key from concentrating traffic on a single shard.
- Spread or copy the hot key so its load is shared.
- Detect the hot key, which the average load hides.

## Core entities

- **Hot key:** a key with far more traffic than the rest.
- **Hot partition:** a shard that holds a hot key.
- **Key split:** writing the key as several sub-keys and summing on read.
- **Key copy:** replicating the key to many nodes.

## High-level design

A hot key is found by sampling the traffic per key, not by looking at the average, which stays healthy while one shard burns. Once found, split it into sub-keys that write to different shards and sum on read, or copy it to many nodes and let readers pick one.

For a counter, a write-sharded counter is the same idea: each shard adds to its own copy, and a reader sums them.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Adding shards is the naive fix and it does not work, because the hot key still lands on one shard. You must change how the key maps, or how many places hold it.

Watch for the shift, too: a key that is cold today becomes hot when one post goes viral or one tenant grows, so the detection has to run continuously, not once at design time.

## Check yourself

:::check[Why does adding shards not fix a hot key?]
The hot key still lands on one shard, so the new shards sit idle. The fix is to change how the key maps or how many places hold it, and detection must run continuously because a key that is cold today can turn hot.
:::
