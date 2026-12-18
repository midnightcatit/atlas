---
tier: working
domain: performance
kind: concept
related: [latency, throughput, queue, batching]
last_reviewed: 2026-12-18
---

In a stable system, the average number of items in it equals the arrival rate times the average time each spends inside.

## In plain terms

:::plain[In plain terms]
In a steady system, the average number of items inside equals how fast they arrive times how long each one stays. It ties together the three numbers people care about: how much work comes in, how long it takes, and how much is in flight at once. Fix any two and the third follows, which is surprisingly useful when you can measure only two.
:::

## A concrete example

A server takes 1,000 requests a second, and each request spends 0.05 seconds being handled. By the law, about 50 requests are in flight at any instant, the concurrency the server must support. If the same arrival rate meets a slower response of 0.2 seconds, 200 requests are in flight, four times the concurrency, and if the server was built for 50 the rest queue and the latency grows further. That is why a small slowdown under load can snowball.

## Where you meet it

You meet this law in capacity planning, in load testing, and in the everyday work of tuning a service, where it explains why latency and throughput rise together as you add concurrency. It is the reason a queue with a steady arrival rate and a fixed service time has a predictable length, and why cutting the time a request spends inside is the most reliable way to cut how many are in flight. It holds for a stable system, which is exactly the case the useful questions fall in.

## Related terms

- [[latency]]
- [[throughput]]
- [[queue]]
- [[batching]]

## Used in

- [22 Measuring time](/low-latency/measuring-time)
- [59 The trade-offs](/mental-model/the-tradeoffs)
