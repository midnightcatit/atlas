---
title: How a feature store works
last_reviewed: 2026-12-16
references:
  - Feast documentation, feast.dev
  - Tecton documentation, docs.tecton.ai
  - Amazon SageMaker Feature Store documentation, docs.aws.amazon.com
---

A [[feature store]] is a shared, versioned place to keep the inputs a model uses. One feature, orders in the last 7 days, is computed once, stored, and read both when the model trains and when it serves, so the two sides see the same value.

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
