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

:::hurry[In a hurry]
[[CQRS]] splits the path that changes data from the paths that read it, so each can be shaped for its own job. The write side is a normalised model that enforces the rules; the read side is one or more denormalised views built for the queries, updated from the write side, usually through events. That lets reads scale apart from writes and use a different store entirely, such as a [[search index]] or a warehouse behind the write database. The cost is lag: a view is behind the write, so a user can save a change and then read a view that has not caught up, and the UI has to handle the gap rather than pretend it away. The failure that bites is exactly that, a save that looks like it failed because the next page shows the old data. The trade-off is only worth it where the read and write shapes genuinely differ, since a view per screen multiplies the systems to keep in sync.
:::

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


:::beginner[Like I'm new]
A single database often has to do two very different jobs at once. When data changes, it has to check all the rules and keep the data tidy and consistent. When data is read, it has to answer questions fast, often by combining several pieces. A tidy shape for one job is a slow shape for the other, so the two pull against each other.

CQRS separates them. Changes go through one model built to enforce the rules, and reads come from separate copies built for the questions being asked, even shaped differently and stored in a different system. The read copies are kept up to date by watching the changes on the write side, usually by listening to the events it produces.

The price is a small delay. A read copy is always a little behind the write, so a person can save a change and then look at a page that has not caught up yet, which looks like the save failed. The design has to expect that and handle it, rather than assume reads are always current. It is worth doing only when the read and write shapes really differ, because every extra read copy is another thing to keep in sync. Think of a shop with a till that records sales and a separate board that shows today's totals, updated a moment after each sale. The one idea to carry: one shape to write, another to read, and a plan for the small gap between them.
:::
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

:::quiz[What does CQRS separate?]
+ The write model from the read model, so each is shaped and scaled for its own load
- The database from the cache
- The client from the server
! CQRS splits the write path from the read path, at the cost of a read model that lags the write and must be kept in sync.
:::
