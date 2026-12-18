---
tier: deep
domain: performance
kind: metric
related: [throughput, jitter, tail-latency, percentiles]
references:
  - Brendan Gregg, Systems Performance
  - Martin Kleppmann, Designing Data-Intensive Applications
last_reviewed: 2026-12-18
---

The time one operation takes from start to finish.

## In plain terms

:::plain[In plain terms]
Latency is how long a single request waits. Send one message, start a stopwatch, and stop it when the answer comes back; that elapsed time is the latency. It is not the same as how many requests the system handles per second, and it is not one number even for a single system: some requests are fast and a few are slow, so people quote the [[percentiles]] rather than a single figure.
:::

## The idea, more precisely

Latency is a duration, best read as a ladder of physical costs. A register access is a fraction of a nanosecond, an L1 cache hit about 1 ns, main memory about 100 ns, a disk seek millions of nanoseconds. A network round trip within a data centre is tens of microseconds and across an ocean tens of milliseconds, and the speed of light sets a floor under each. Latency adds along a path: if a request touches a client, a [[load balancer]], a service and a database, the end-to-end latency is the sum of every hop. Because the distribution has a long tail, a single average hides the slow requests users notice, which is why [[percentiles]] are quoted.

## A concrete example

A simple [[HTTP]] request to a service in the same data centre might break down as: 0.5 ms for the [[TCP]] and [[TLS]] handshake on a warm connection, 0.2 ms in the load balancer, 1 ms of application logic, 0.5 ms for a database query, and 0.3 ms to serialize the response, about 2.5 ms in total. Add a cross-region hop and the network alone adds 30 to 70 ms. The same service might have a median of 2 ms and a 99th percentile of 200 ms, a hundred-fold gap caused by [[garbage collection]], a cache miss, or a query that hit a lock.

## Where you meet it

You meet latency in every performance report and every service level objective: p99 under 100 ms, p50 under 10 ms. Cloud providers publish latency tables, and network engineers quote the round-trip time between regions as a fixed budget. On a CPU, the [[memory hierarchy]] is a latency hierarchy, and the craft of cache-friendly code is about not paying the slow rungs. In trading, firms measure the time from a market data packet to an order leaving for the exchange, the [[tick-to-trade]], in nanoseconds.

## What people get wrong

Latency is not throughput, though the two are constantly confused. Latency is the time for one operation; [[throughput]] is how many finish per second. A highway can move thousands of cars an hour and still have a long travel time, and a system can have low per-request latency and low throughput if it processes one request at a time. People also trust the average, which hides the tail, and compare latencies from different points in a path.

## The first principle

Latency exists because work takes time and distance costs time. Nothing happens instantly: a signal must travel, a gate must switch, a disk must seek, a packet must cross an ocean. A system's latency is the sum of the delays along the path a request takes, so the only ways to reduce it are to shorten the path, remove a slow stage, or move the work closer to the reader. Latency is additive and physical, and no clever code removes a delay baked into the distance and the hardware.

## Related terms

- [[throughput]]
- [[jitter]]
- [[tail latency]]
- [[percentiles]]

## Used in

- [Performance engineering](/systems/performance-engineering)
- [Measuring time](/low-latency/measuring-time)
- [The memory hierarchy](/foundations/memory-hierarchy)
