---
title: Quant, a tick end to end
last_reviewed: 2026-12-01
references:
  - Dean, Norvig, and contributors, "Latency numbers every programmer should know"
  - Beeks and exchange colocation documentation, for the physical path
  - Databento and exchange protocol documentation, for the feed and order path
---

A market data tick arrives and an order goes out. The whole budget is a handful of microseconds, and it is spent almost entirely below the application: on a packet crossing a wire, a driver reading a ring, and a strategy doing arithmetic on a fixed-point number. This is the low-latency path a trading system is built around, and beside it, the slower research path that decides what the hot path should do.

:::plain[In plain terms]
There are two journeys here, and they have opposite priorities. The hot path cares about one number, how long from a market event to an order, and it will spend money and complexity to shave microseconds. The research path cares about how much history you can read and how fast you can test an idea, and it is happy with seconds. The same firm runs both, and the line between them is where most of the engineering lives.
:::

## The picture

:::figure[diagram]

## The whole stack, in one picture

:::figure[stack]

The lit rungs are all low. A trading system lives in the silicon, the core, the kernel, and the wire, and it works hard to keep everything above the wire out of the way. The managed services that dominate a web product are almost absent from the hot path, appearing only on the research side.

## The hot path, step by step

:::figure[sequence]

Every step is a few hundred nanoseconds, and the largest is the exchange round trip, which is physics and the [[matching engine]], not your code. The first two steps are the ones the software controls most: getting the packet out of the network card without a kernel copy, and keeping the ring the card writes into free of locks. A [[kernel bypass]] and a [[lock-free]] [[ring buffer]] are modules 19 and 23 in production form.

## Where the time goes

:::figure[latency]

On a log scale the exchange round trip is the long bar, and it is the one you cannot remove, only attack with [[colocation]] and a shorter cable. Everything you can control lives in the two short bars, and the discipline is to keep them short: no allocation on the path, no lock, no branch you cannot predict, and the working set pinned in cache.

## The two paths

The **hot path** is the sequence above: a tick in, an order out, in microseconds, on hardware pinned and dedicated to the job. It is modules 19, 22, 23, and 24 stacked into one process, and it is why the low-latency track exists.

The **research path** is the opposite. Tick and quote history is far too large to hold in memory and too valuable to lose, so it lives in [[object storage]] as compressed columnar files. A [[warehouse]] reads those files and turns them into the features a model wants; a [[backtest]] replays history against the strategy to see whether it would have made money; and only then is the result written into the hot path, as code, and deployed. The research path runs in seconds or minutes; the hot path it produces runs in microseconds.

## What the services really are

The research stack is the same managed services a web company uses, pointed at market data:

- **Object storage (S3, GCS).** Tick history as Parquet files: cheap, durable, and slow to search, which is why you scan it with a warehouse rather than by hand. Underneath, modules 14 and 18.
- **The warehouse (Snowflake, BigQuery).** Columnar files read in parallel by rented compute, built for scanning billions of rows rather than serving one. Underneath, modules 12 and 14 again, with the parallelism of module 21.
- **The message bus (Kafka).** The live feed inside the firm, an ordered log of events that many consumers read at once, which is the same ring buffer idea at a larger scale.

None of this is on the hot path, and that is the point. The systems that keep the numbers honest are allowed to be slow, as long as the numbers they produce are right.

## Where this bites

- **The exchange is the floor.** Colocation, a shorter path, and a faster matching engine are the only ways under the round trip. Everything else is your own overhead.
- **No allocation, no locks, no surprises.** The hot path is written so that the worst case is close to the average, which is what a tail-latency number measures.
- **Two clocks, two cultures.** The research path optimizes throughput and correctness over months of data; the hot path optimizes the ninety-ninth percentile over microseconds. Mixing them up is how a backtest becomes a surprise in production.
- **Determinism is a feature.** [[Fixed point]] and integer arithmetic, from module 09, mean two machines produce the same bits, which a latency-critical system needs and a floating-point one does not give for free.
