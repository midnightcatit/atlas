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
