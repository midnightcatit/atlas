---
tier: working
domain: performance
kind: mechanism
related: [throughput, latency, pipelining, memory hierarchy]
last_reviewed: 2026-12-18
---

Collecting several items and processing them together, so a fixed per-batch cost is shared instead of paid per item.

## In plain terms

:::plain[In plain terms]
Batching means doing many small things at once instead of one at a time. Most operations carry a fixed overhead: a lock, a system call, a network round trip, a database commit. That cost is paid whether you move one item or a thousand, so grouping the items makes the overhead disappear into the total. The price is a small wait while the batch fills.
:::

## A concrete example

Inserting rows into a database one statement at a time costs a round trip and a commit each time, so 1,000 inserts at roughly 1 millisecond apiece take about a second. Send them as one transaction of 1,000 rows and the whole thing finishes in a few milliseconds, because the fixed commit cost is paid once. A [[GPU]] works the same way: running one matrix multiply over a batch of 256 inputs costs little more than over a single input.

## Where you meet it

You meet batching in the write path of databases and log files, in a Kafka producer's `batch.size`, and in the network, where large frames amortize the per-packet header. Machine learning serves requests in batches to fill a GPU, and a web app that fixes an "N+1 query" problem is batching by another name. It trades a little added [[latency]] for much higher [[throughput]], which is usually a good deal.

## Related terms

- [[throughput]]
- [[latency]]
- [[pipelining]]
- [[memory hierarchy]]

## Used in

- [25 Hardware acceleration](/low-latency/hardware-acceleration)
- [59 The trade-offs](/mental-model/the-tradeoffs)
