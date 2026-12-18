---
tier: deep
domain: performance
kind: metric
related: [latency, throughput, monotonic-clock]
references:
  - Brendan Gregg, Systems Performance
  - Martin Kleppmann, Designing Data-Intensive Applications
last_reviewed: 2026-12-18
---

Variation in a signal or timing from one event to the next.

## In plain terms

:::plain[In plain terms]
Jitter is how much the timing wobbles. If a task is supposed to run every 10 milliseconds, jitter is the difference between the times it actually ran and the perfect 10 ms spacing. A little is normal; a lot means the timing is unreliable. It is not about being fast or slow on average, it is about being consistent. A clock with low jitter ticks evenly, and a system with low jitter delivers each response in about the same time.
:::

## The idea, more precisely

Jitter is the spread of a set of timings around their intended value, usually stated as a [[standard deviation]] or a peak-to-peak range. It is a property of the distribution, not the mean, so a system can be fast on average and still have terrible jitter. In a clock, jitter is the deviation of each edge from where it should be, caused by power-supply noise, thermal drift and the phase-locked loop. In a network, it is the variation in packet delay, which matters most to real-time traffic: a voice call fails when packets arrive out of step even if they all arrive. In a scheduler, it is how far a periodic wake-up drifts.

## A concrete example

A trading system schedules a task every 100 microseconds. With an idle machine it fires at 100.0, 200.1, 300.0 and 400.2 us, so the jitter is a fraction of a microsecond. Under load, with interrupts and other threads competing, it fires at 100.0, 240.5, 300.1 and 520.9 us, so individual gaps swing between 60 and 220 us, a peak-to-peak jitter of 160 us. On a network, a voice stream over a link with 20 ms average latency but 5 ms of jitter needs a buffer deep enough to absorb the jitter, and that buffer is itself added latency.

## Where you meet it

You meet jitter in every timing specification: oscillators quote phase jitter in picoseconds, network paths quote packet delay variation, and audio systems quote clock jitter because it shows up as noise. Real-time systems care about it most: an audio interface, a robot controller or a [[market data feed]] fails on jitter, not average speed. In distributed systems it is why two machines' clocks drift apart and why protocols use a monotonic source rather than trusting wall time.

## What people get wrong

Jitter is not the same as latency, and lowering one does not always lower the other. You can reduce average latency by adding a fast path and still increase jitter if that path is only sometimes taken. People also treat jitter as random noise to average away, when the distribution and its worst case are the point; an average hides exactly the spikes that break a real-time deadline.

## The first principle

Jitter exists because the timing of an event is never generated in isolation. A clock is disturbed by the power supply and the temperature around it, a task waits behind whatever else the machine is doing, and a packet queues behind other packets. Each adds a small, varying delay, and the variation is what jitter measures. A signal or a schedule is only as steady as the environment that carries it, so if you need low jitter you must remove the sources of variation, not just make the average fast.

## Related terms

- [[latency]]
- [[throughput]]
- [[monotonic clock]]

## Used in

- [Measuring time](/low-latency/measuring-time)
- [Performance engineering](/systems/performance-engineering)
