---
tier: deep
domain: performance
kind: metric
related: [latency, jitter, pipeline]
references:
  - Brendan Gregg, Systems Performance
  - Martin Kleppmann, Designing Data-Intensive Applications
last_reviewed: 2026-12-18
---

How many operations finish per unit of time, regardless of how long each one takes.

## In plain terms

:::plain[In plain terms]
Throughput is the rate of finished work: requests per second, messages per second, bytes per second. It does not care how long any one request took, only how many got done in a stretch of time. It is the width of the pipe, not the length of the trip. You can raise it by doing more at once, by batching, or by making each unit of work cheaper, and it is measured separately from how long a single request waited.
:::

## The idea, more precisely

Throughput is a count over a window, and it is bounded by the slowest shared resource in the system. If a database can commit 10,000 transactions a second, no front end built on it will exceed that, however many workers you add. Throughput and [[latency]] are linked by [[little's law]]: the number of requests in flight equals the arrival rate times the time each spends inside, so at fixed concurrency, higher throughput means higher latency. The two can also be raised together by overlapping work: a [[pipeline]] finishes one item per clock though each takes several, which is throughput bought with latency.

## A concrete example

A single disk can do about 200 random reads a second if each seek takes 5 ms, but the same disk can stream a gigabyte a second if the reads are sequential and it never seeks. Throughput moved by three orders of magnitude with the same hardware, because the access pattern changed, not the device. A web server on one core might serve 5,000 small requests a second, each taking 1 ms of CPU, and a second core lifts it to about 10,000, since throughput scales with parallel capacity when the work is independent.

## Where you meet it

You meet throughput in every capacity plan and benchmark: a Kafka broker at a million messages a second, an [[API gateway]] at 100,000 requests a second, a memory channel at 40 gigabytes a second. Databases quote transactions per second, network cards quote packets and bits per second, and a [[CDN]] quotes the bytes it can serve. When a service adds machines to handle a spike it is buying throughput, not latency, and if latency stays flat as load grows the system is scaling well.

## What people get wrong

People treat throughput and latency as the same axis and assume reducing one reduces the other, but the relationship is not that simple. More concurrency raises throughput and often raises latency, because requests now queue. Less concurrency lowers latency and can lower throughput. The two are separate dials. Others quote a throughput number without saying at what latency, which makes it meaningless, since a system can push more work through if you let the queue grow.

## The first principle

Throughput exists because work in a real system is not instantaneous and resources are finite, so the rate of finished work is what limits how much service you can offer. Throughput is set by the bottleneck, the one resource all requests must pass through, and adding capacity elsewhere does nothing until that resource is relieved. A system's capacity is the capacity of its narrowest shared stage, so the first job in any scale-up is to find which stage saturates first.

## Related terms

- [[latency]]
- [[jitter]]
- [[pipeline]]

## Used in

- [Performance engineering](/systems/performance-engineering)
- [Measuring time](/low-latency/measuring-time)
