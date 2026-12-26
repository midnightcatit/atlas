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

:::hurry[In a hurry]
A hot key is one key that takes far more traffic than the rest, so whichever shard holds it does all the work. An even spread of keys is not an even spread of traffic, because one celebrity, tenant, or product can take far more requests than the rest, and adding shards does not help since the key still maps to one of them. The fix has to change how the key maps or how many places hold it: split the hot key into sub-keys that write to different shards and sum on read, or copy it to many nodes and let readers pick one. The failure that bites is one viral post or one large tenant pinning a single shard at full CPU while the rest sit idle, and every request for that key timing out. Detection is the first job and the average hides it, because the fleet looks healthy while one shard burns, so sampling is done per key rather than per server.
:::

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


:::beginner[Like I'm new]
When data is spread across many machines by a key, the machines are usually evenly loaded, because the keys are spread evenly. But an even spread of keys is not an even spread of traffic: one item can be far more popular than all the others, and every request for it goes to the one machine that holds it. That item is a hot key, and its machine does all the work while the others sit idle.

The surprising part is that adding more machines does not help. The hot key still lands on exactly one of them, so the busy machine stays busy no matter how many others you add. The fix is not more capacity but a change in how the key is handled. One way is to split the key into several pieces that live on different machines, and add the pieces back together when someone reads. Another is to keep copies of the key on many machines and let each reader pick one, so the requests spread out.

Finding the hot key is the first job, and it is easy to miss because the overall picture looks fine: the fleet as a whole is not busy, only one machine is. So the load has to be watched per key, not just per machine, and it has to be watched all the time, since a quiet key becomes hot the moment something goes viral. Think of a single popular item in a shop: adding more tills does not help if everyone wants the one thing kept behind a single counter. The one idea to carry: even keys are not even traffic, so split or copy the popular one.
:::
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

:::quiz[What actually relieves a hot key?]
+ Changing how the key maps or how many places hold it, so the traffic spreads
- Adding more shards to the cluster
- Raising the cache size
! The hot key still lands on one shard, so more shards sit idle. The fix changes the key's mapping or replicates it across a few places.
:::
