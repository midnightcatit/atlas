---
title: How a feature store works
last_reviewed: 2026-12-16
references:
  - Feast documentation, feast.dev
  - Tecton documentation, docs.tecton.ai
  - Amazon SageMaker Feature Store documentation, docs.aws.amazon.com
---

A [[feature store]] is a shared, versioned place to keep the inputs a model uses. One feature, orders in the last 7 days, is computed once, stored, and read both when the model trains and when it serves, so the two sides see the same value.

:::hurry[In a hurry]
A [[feature store]] is a shared, versioned place to keep the inputs a model uses, so one feature is computed once and read both when the model trains and when it serves. That stops train/serve skew, the bug where the model is right offline and wrong in production because the two sides compute a feature differently. It keeps two copies: an offline history in the warehouse for training, and an online latest value in a [[key-value store]] for a fast lookup at serving time, both written from one definition. Training needs point-in-time correctness, the value as of the label time, or the model learns from the future and the offline metric is inflated. The trade-off is that the two copies can drift, so the lag between the offline and online write is watched, and a feature too expensive to compute on the serving path must be precomputed and kept fresh.
:::

:::plain[In plain terms]
A feature store keeps the facts a model is fed, in one shared place, so the value used to train the model and the value used to run it are the same. It stops the model from seeing one thing in training and another in production.
:::

## Requirements

### Above the line

- Define a feature once and reuse it.
- Serve the latest value at low latency.
- Read the history for training.

### Below the line

- Keep training point-in-time correct.
- Version a feature definition.
- Keep the online and offline copies consistent.

## Core entities

- **Feature:** one computed input, with a definition.
- **Offline store:** the historical values, in the warehouse.
- **Online store:** the latest value per key, low latency.
- **Registry:** the definitions and their versions.
- **Point-in-time join:** a join that uses the value as of a time.

## API

Training reads history with a point-in-time join; serving reads the latest value by key.

```text
# training
get_historical(["orders_7d"], entity=user, as_of=label_time)
# serving
get_online(["orders_7d"], entity=user)  -> { orders_7d: 12 }
```

## High-level design


:::beginner[Like I'm new]
When a machine learning model is trained, it learns from a set of inputs, the features. When it runs for real, it is fed those same features. If the two are built in different places, they can end up slightly different, and the model then behaves well in testing and badly in real use. A feature store is a shared place that computes each feature once and hands the same value to both sides, so that gap cannot open.

The tricky part is that the two sides need the data in different shapes. Training looks back over history, so it needs the whole past. Serving needs the latest value for one user, quickly, on the spot. So the store keeps two copies of each feature: a full history in a warehouse for training, and the current value in a fast store for serving. Both are written from the single definition, so they agree.

There is a subtle trap in training. A feature used for a past example has to be the value as it was at that moment, not the value today, or the model secretly learns from the future and looks better than it is. The store handles that by reading history as of the right time. Think of a shared recipe card that both the test kitchen and the restaurant use, so the dish tastes the same in both places, with a note of what the ingredients were on each day. The one idea to carry: one definition, two copies, and training that only sees the past.
:::
1. A pipeline computes a feature from events.
2. It writes the history to the offline store.
3. It writes the latest value to the online store.
4. Training reads history with a point-in-time join.
5. Serving reads the latest value by key at inference.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

One definition feeding two stores is the design, and it exists to kill train/serve skew: without it, the training job computes a feature one way and the serving code another, and the model is wrong in production and right offline. The two copies are the risk, so both must be written from the same definition, or they drift. The parts that bite are the point-in-time join, which must use the value as of the label time or the model learns from the future, the lag between the offline and the online write, and a feature too expensive to compute on the serving hot path.

## Check yourself

:::check[Why does a feature store exist?]
To kill train/serve skew. Without one definition feeding both stores, the training job computes a feature one way and the serving code another, so the model is right offline and wrong in production. Both copies must come from the same definition.
:::
