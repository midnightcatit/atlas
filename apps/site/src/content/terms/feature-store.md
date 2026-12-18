---
tier: working
domain: machine learning
related: [embedding, data warehouse, materialized view, stream processor]
last_reviewed: 2026-12-18
---

A shared store of computed features, so one definition serves the [[backtest]] and the live path.

## In plain terms

:::plain[In plain terms]
A [[feature store]] keeps the numbers a model is fed, computed once and shared. A feature like "spend over the last 30 days" is worked out in one place, stored, then read by the model both while it trains and while it serves live traffic. Because both paths read the same definition, the model sees the same kind of input in training and in production.
:::

## A concrete example

A recommender needs "clicks in the last hour" for each user. The store writes it to two places: an online store for fast reads at serving time, answering in under ten milliseconds, and an offline store that holds the history for training. Both come from one definition, so the training data and the live data cannot drift apart. Without this, a feature computed one way in training and another way in production causes the model to quietly fail after launch.

## Where you meet it

You meet feature stores in tools like Feast and Tecton, in the ML platforms of the big clouds, and in the pipelines of a recommendation or fraud system. They sit between the data that flows in, often from a [[stream processor]], and the model that reads it. The value is consistency: one place defines each feature, so training and serving agree, and a feature can be reused by several models without being redefined each time.

## Related terms

- [[embedding]]
- [[data warehouse]]
- [[materialized view]]
- [[stream processor]]

## Used in

- [Design a recommendation system](/design/recommendation)
- [Quant: a tick, end to end: Data pipeline](/journeys/quant/data-pipeline)
