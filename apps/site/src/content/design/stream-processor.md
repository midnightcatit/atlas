---
title: How a stream processor works
last_reviewed: 2026-12-16
references:
  - Apache Flink documentation, flink.apache.org
  - Tyler Akidau et al., "The Dataflow Model", VLDB, 2015
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A [[stream processor]] reads events as they arrive and computes over them in flight, so a number is live, not an hour old. It holds state, counts and joins over a window, and checkpoints that state so a crash can replay. It turns a firehose into aggregates and alerts.

:::hurry[In a hurry]
A stream processor reads events as they arrive and computes over them in flight, so a number is live, not an hour old. It holds state, counts and joins over a window, and checkpoints that state so a crash can replay, which turns a firehose of events into live aggregates and alerts. Everything hangs on state and time. Key the stream so one entity's events reach one operator, hold that operator's state between events, and checkpoint the state together with the source offset, so a restart resumes at the right place without replaying from the very start. Event time is when the event happened, not when it arrived, so [[watermark|watermarks]] wait a bounded time for stragglers and drop the rest. Claim [[exactly-once]] only with an idempotent sink or a real transaction, never by wishful thinking. Expire state with the window, and watch a hot key that piles up one operator's memory and one partition's work.
:::

:::plain[In plain terms]
A stream processor does the math while the events flow, not after the fact. It keeps a running total for each key over a window and updates the answer as each event lands.
:::

## Requirements

### Above the line

- Compute over an unbounded stream without a batch step.
- Keep per-key state, like a count over a window.
- Emit a result as the window closes.

### Below the line

- Survive a crash without losing or double-counting.
- Handle late events with a defined lateness bound.
- Scale by partitioning the stream across operators.

## Core entities

- **Event:** one record with a key and an event time.
- **Keyed state:** per-key values kept between events.
- **Window:** the time or count span an aggregate covers.
- **[[Watermark]]:** the point past which late data is dropped.
- **Checkpoint:** state and offset saved together.

## API

A job is a graph of operators, usually declared in code. The stream is the input; the sink is the output.

```text
stream.keyBy(key)
  .window(Tumbling.of(1m))
  .reduce(count)
  .sink(output)
```

The same operators run on each partition of the keyed stream.

## High-level design

1. Events arrive from a partitioned source, in order within a partition.
2. The job keys each event and routes it to the owning operator.
3. The operator updates keyed state and holds it until the window closes.
4. On close, or on a watermark, it emits the result to the sink.
5. Periodically, state and offset are checkpointed together.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a running scoreboard that updates the instant a point is scored, rather than tallying everything after the match. It keeps a running total for each player, and the total is correct to this second. That is a stream processor: it does the arithmetic while events flow, not from a stored pile afterward.

The first idea is that the process must keep a memory between events. A running total only makes sense if the total from the last event is still around when the next one lands. So the state is grouped by a key, like a player, so one key's events all reach one worker that holds that key's total.

The second idea is that time is slippery. Events arrive late, out of order, jumbled by the network. The time that matters is when the event really happened, not when it showed up. So the processor waits a bounded while for the stragglers and then closes the window and drops whatever comes even later, rather than waiting forever.

The third idea is surviving a crash. While it computes, the processor also saves its totals and its place in the stream, side by side. On restart it picks up from that saved place, so it neither loses a count nor counts the same event again.

The last idea is honesty about guarantees. A result is exactly-once only when the place it is written is itself careful, either able to ignore a repeat or wrapped in a real transaction. Otherwise a crash and replay can count an event twice, and no amount of cleverness upstream fixes that. The one idea: keep state per key, judge time by when events happened, save state with your place in the stream, and never claim more than the sink can keep.
:::

Everything hangs on state and time. Key the stream so one entity's events reach one operator, hold that operator's state, and checkpoint state with the source offset so a restart resumes without replaying from the start. Event time is when the event happened, not when it arrived, so use watermarks to wait a bounded time for stragglers and drop the rest. Claim [[exactly-once]] only with an idempotent sink or a real transaction. Expire state with the window, and watch a hot key that piles one operator's memory and one partition's work.

## Check yourself

:::check[Why checkpoint state with the source offset?]
So a restart resumes at the right place without replaying from the start. Keying the stream keeps one entity's events on one operator, and event time with watermarks waits a bounded time for stragglers and drops the rest.
:::
