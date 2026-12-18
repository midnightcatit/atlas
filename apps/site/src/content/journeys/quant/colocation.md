---
title: Colocation
last_reviewed: 2026-12-02
references:
  - Exchange colocation and proximity hosting documentation, CME and Nasdaq
  - Speed of light in fibre, and the latency of a round trip
---

The lowest-latency systems are not only software problems. Once the code is fast, the remaining time is the journey of the signal itself, and the only way to shorten it is to move the machine closer to the exchange. [[Colocation]] is the physical layer of the trading journey: a cabinet in the exchange's own data centre, a short cable to the [[matching engine]], and the speed of light as a hard constraint.

:::plain[In plain terms]
Light in a fibre travels about two hundred kilometres per millisecond, round trip, so a server three thousand kilometres away pays at least thirty milliseconds just in travel. You cannot code your way out of that. Colocation means putting your server in the same building as the exchange, so the round trip is metres of cable instead of an ocean.
:::

## The job

- **Minimise distance.** The exchange's colocation facility is the closest a machine can be to the matching engine. Every metre is nanoseconds.
- **Minimise the path.** A cross-connect straight to the exchange handoff, not a routed path through a provider.
- **Maximise determinism.** The same hardware, the same network path, and the same load for every participant, so the race is fair and the tail is tight.

## The physical path

The round trip is a chain of fixed costs, and each is worth naming:

1. **Your server to your switch.** Metres of copper or fibre, tens of nanoseconds.
2. **Your switch to the exchange handoff.** A cross-connect, a few hundred nanoseconds of switch and cable.
3. **The exchange's own path.** Its gateway and matching engine, microseconds.
4. **The return.** The same in reverse.

The speed of light sets the floor on step 1 and 2: a round trip of one hundred metres of fibre is about one microsecond, and no engineering removes it. This is why exchanges sell space by proximity, and why the cross-connect is shorter than the aisle.

## Engineering the edge

- **The same firmware and a tuned OS.** Jitter is as bad as latency here, so the machines are identical and the kernel is trimmed (module 19).
- **Hardware timestamping.** The network card stamps incoming packets, so the receive time is exact and not a software estimate (module 22).
- **Precision time.** [[GPS]] and [[PTP]] keep every machine on the same clock, so timestamps are comparable across the fleet (module 37).

## Failure modes

- **A longer path than advertised.** A cross-connect re-routed by the exchange adds microseconds with no notice. Measure the path, do not assume it.
- **Contention for the shared path.** The exchange network is shared; a burst from other participants can add jitter that is not yours.
- **A single cabinet is a single failure.** Colocation concentrates everything in one room that can lose power or cooling. The speed is worth the concentration, and you plan for it.

## Where the time goes

On the colocated path, the exchange round trip is tens of microseconds, mostly the matching engine and the switches, not the cable. Everything the software controls is the short end. Colocation is the recognition that, past a point, the only lever left is physics, and the job is to be as close to the light as the exchange allows.
