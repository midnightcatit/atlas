---
title: CQRS
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Fowler, "CQRS", martinfowler.com/bliki/CQRS.html
  - Chris Richardson, "CQRS", microservices.io
  - Greg Young, "CQRS Documents", 2010
---

[[CQRS]] separates the write model from one or more read models, each shaped for its own query. The write side enforces the rules on a normalised model; the read side serves denormalised views that a query can answer without joins.

:::plain[In plain terms]
In plain terms, CQRS splits the path that changes data from the paths that read it, so each can be shaped for its own job.
:::

## Requirements

- Let writes enforce the rules on a model built for correctness.
- Let each read run against a view built for that query, not the write shape.
- Keep the read views in step with the write side.

## Core entities

- **Command:** a request to change state, handled by the write model.
- **Query:** a read, served by a read model.
- **Projection:** the code that builds a read view from changes.
- **Read model:** a denormalised view for one query.

## High-level design

A command updates the write model, which emits an event. A projection consumes the event and updates the read model. A query reads the read model directly, with no joins and no lock on the write side.

The two sides scale apart: writes and reads can use different stores and different shapes.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Building a view for every screen multiplies the systems to keep in sync, so use CQRS only where the read and write shapes genuinely differ. The cost is lag: the read model is behind the write, so a user can write and then read a view that has not caught up.

Handle the gap in the product. After a write, read that user from the write side for a short window, or show the write optimistically and reconcile when the view catches up.

## Check yourself

:::check[Why should CQRS be used only where read and write shapes genuinely differ?]
Building a view for every screen multiplies the systems to keep in sync, and the read model lags the write. The gap has to be handled in the product, so the cost is only worth it when the shapes really differ.
:::
