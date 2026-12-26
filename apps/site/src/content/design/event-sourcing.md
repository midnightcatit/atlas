---
title: Event sourcing
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Fowler, "Event Sourcing", martinfowler.com/eaaDev/EventSourcing.html
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 11
  - Greg Young, "CQRS and Event Sourcing", 2010
---

[[Event sourcing]] persists state as an append-only sequence of events, and derives the current state by replaying them. The events are the truth; the current row is just one reading of them. That changes what you store, what you can rebuild, and what you may never edit.

:::hurry[In a hurry]
[[Event sourcing]] stores every change as an event in an append-only log and derives the current state by replaying them, instead of keeping only the latest row. Storing only the latest row throws away how you got there, along with the audit trail and the ability to rebuild a read model, so the log is the source of truth and the current row is a projection. That lets a new read model be built by replaying the same stream without touching the writer, which is how banks and ledgers have worked for centuries. The hard rule is immutability: an event that has been written must replay forever, so a schema change is a new event type with a version, never an edit in place, or a rebuild fails on data the new code cannot read. Replaying the whole log on every read does not scale, so periodic snapshots shorten the replay to the events since the last one. The trade-off is operational: the log grows without bound and every event must stay readable for years.
:::

:::plain[In plain terms]
In plain terms, event sourcing stores the sequence of changes, not just the current value, and rebuilds the current state by replaying them.
:::

## Requirements

- Record every change as an event, in the order it happened.
- Rebuild any state by replaying the events from the start.
- Keep the events immutable, so history cannot be rewritten.

## Core entities

- **Event:** one immutable fact, such as "order placed".
- **Stream:** the ordered events for one entity.
- **Projection:** a read model built by replaying events.
- **Snapshot:** a stored state that shortens replay.

## High-level design


:::beginner[Like I'm new]
Most systems keep only the current state of a thing, the latest row in a table. Event sourcing keeps the whole history instead: every change is written down as an event, in order, and never changed. The current state is worked out by replaying those events from the beginning.

The reason is that the history is often the valuable part. With it, you can answer what something looked like last week, build a new way of reading the data by replaying the same events, and always explain how the current state came to be. Banks and ledgers have worked this way for a very long time. The events are the truth, and any current view is just a summary built from them.

Two rules make it work. First, an event, once written, can never be changed, so if the meaning of the data shifts you add a new kind of event rather than editing the old ones, or replaying history later breaks. Second, replaying the entire history every time is slow once the history is long, so the system saves occasional snapshots and only replays what came after the last one. Think of a bank passbook that lists every deposit and withdrawal in order, from which the balance is worked out, rather than a card that shows only the balance today. The one idea to carry: keep the ordered history as the truth, and build the current state from it.
:::
A command produces one or more events, which are appended to the stream. The current state is the result of folding the events in order. A read model is a projection of the same events, and a new read model can be built by replaying from the beginning without touching the write side.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Replaying the whole stream on every read is the naive start, and it gets slow as the log grows. Keep periodic snapshots and replay only the events since the last one.

The harder rule is immutability. An event schema cannot be edited in place, because old events still have to replay. A change is a new event type, and a version on the old one, or a rebuild fails on data that no longer matches the code.

## Check yourself

:::check[Why can an event schema not be edited in place?]
Old events still have to replay, and a replayed event that no longer matches the code takes the wrong path. A change is a new event type with a version on the old one, and snapshots keep a read from replaying the whole stream.
:::

:::quiz[In event sourcing, what is the source of truth?]
+ The ordered log of events, with the current state derived by replay
- The current state row, with the events as an audit log
- A nightly snapshot
! The events are the truth and the state is a projection. A snapshot is a shortcut so a read does not replay the whole stream.
:::
