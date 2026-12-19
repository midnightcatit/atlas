---
title: Design a recommendation system
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Xavier Amatriain, "Building Industrial-Scale Recommender Systems", 2016
  - Covington, Adams and Sargin, "Deep Neural Networks for YouTube Recommendations", RecSys, 2016
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Chip Huyen, Designing Machine Learning Systems, O'Reilly, 2022
---

A recommendation system scores and ranks items for a user in real time. It takes a huge catalog and a sparse signal of what people did, and returns a short ranked list fast enough to fill a page.

:::hurry[In a hurry]
A recommendation system scores and ranks items for a user in real time. It takes a huge catalog and a sparse signal of what people did, and returns a short ranked list fast enough to fill a page. The design is a funnel: a cheap candidate stage reduces millions to hundreds, and an expensive ranker orders those. Candidates come from several sources, such as an [[embedding]] nearest-neighbour lookup in a [[vector store]], recent popularity, and the user's history, merged before ranking. The ranker reads features from a [[feature store]], which keeps one definition per feature and serves point-in-time values for training, so a feature is computed the same way offline and online; a feature computed two ways quietly destroys a model, being right in training and wrong at serving. The failure that bites is the freshness gap: a model trained on last week's data cannot react to what the user just clicked, so recent actions are added as features at serving time.
:::

:::plain[In plain terms]
An app wants to show you things you might like, chosen from millions. It first picks a few hundred candidates cheaply, then ranks them with a model. The model needs the same facts about you and the items at serving time as it had while learning, which is the hard part to keep true.
:::

## Requirements

- Return a ranked list of items for a user in real time.
- Narrow a huge catalog to a short list cheaply.
- Rank by predicted engagement, not just popularity.
- Use fresh signals, such as what the user just did.
- Keep training and serving features consistent.

Below the line: explanations, diversity, and business rules. The catalog is large and the query is per-user, so the design is a two-stage funnel. A slightly stale model is fine; a feature that disagrees between training and serving is not.

## Core entities

- **User:** a profile and a history of actions.
- **Item:** a piece of content with features.
- **Feature:** a number used by the model, from a user, an item, or a context.
- **Candidate:** an item that passed the first stage.
- **Score:** the model's predicted engagement for an item.

## API

```http
GET /v1/recommendations?user=u_9&limit=20
```

```json
{ "items": [ { "id": "i_1", "score": 0.83 } ] }
```

The read returns a ranked list. The candidate stage runs first, then the ranker, so the response stays fast.

## High-level design

1. The request gathers the user's recent actions and context.
2. A candidate stage retrieves a few hundred items by similarity or rules.
3. Features for the candidates are fetched from a [[feature store]].
4. A ranker scores the candidates and returns the top list.
5. The served list and the user's reaction are logged as training data.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a shop with millions of items that has to pick the twenty best for you the moment you walk in. Checking all million one by one is far too slow, so the shop works in two steps: first a quick pull of a few hundred things that might fit, then a careful ranking of just those. That is a recommendation system, and the two-step funnel is the shape of it.

The first idea is the cheap net first. The first stage can be crude, because it only needs to keep the good items and throw away the rest, not order them. It gathers candidates from a few angles: items similar to what you have liked, what is popular now, and your own history. Cheap and broad beats slow and exact here, because the second stage does the real work.

The second idea is the score. A model predicts how likely you are to engage with each candidate, and the top of that list is what you see. The model is only as good as the facts you feed it.

The third idea is the one that quietly breaks the whole thing. The facts the model uses, its features, must be computed the same way when it learns and when it serves. If a feature is put together one way in training and a slightly different way live, the model is right while learning and wrong in front of the user, and nothing obvious flags it. So one place owns each feature's definition and hands out the value as it was at that moment in time.

The last idea is freshness. A model trained on last week's clicks cannot react to what you just did a second ago, so your newest actions are added as features at serving time. The one idea: a cheap broad net, a careful ranker, one definition per feature, and fresh signals at the moment of serving.
:::

The design is a funnel: a cheap candidate stage reduces millions to hundreds, and an expensive ranker orders those. Candidates come from several sources, such as an [[embedding]] nearest-neighbour lookup in a [[vector store]], recent popularity, and the user's history, merged before ranking. The ranker reads features from a [[feature store]], which keeps one definition per feature and serves point-in-time values for training, so a feature is computed the same way offline and online; a feature computed two ways quietly destroys a model. The failure that bites is the freshness gap: a model trained on last week's data cannot react to what the user just clicked, so recent actions are added as features at serving time.

## Check yourself

:::check[Why must a feature be computed the same way offline and online?]
A feature computed two ways quietly destroys a model: it is right in training and wrong at serving. A feature store keeps one definition and serves point-in-time values, so the ranker reads the same feature training did. Candidates come from a cheap stage and the ranker orders them.
:::
