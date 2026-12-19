---
title: Design a top-K heavy hitters service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Cormode and Hadjieleftheriou, "Finding Frequent Items in Data Streams", VLDB, 2008
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Rajaraman and Ullman, Mining of Massive Datasets, Cambridge University Press, 2011
  - Jay Kreps, "The Log", LinkedIn Engineering, 2013
---

A top-K heavy hitters service finds the most frequent items in a huge stream. The stream is too large to store, so the counts cannot be exact without unbounded memory, and the design trades a little accuracy for a bounded footprint. The answer is a sketch that tracks likely heavy hitters, merged across shards, and reported as a ranked list.

:::hurry[In a hurry]
A top-K heavy hitters service finds the most frequent items in a huge stream. The stream is too large to store, so the counts cannot be exact without unbounded memory, and the design trades a little accuracy for a bounded footprint. The answer is approximate but very likely right at the top, which is all that matters. The sketch is the design: a count-min sketch gives an approximate count per item in fixed memory, and a heap or a candidate list keeps the likely heavy hitters, so the top-K are found without storing every item. Merging sketches is cheap and associative, so many shards combine into one view. The failure that bites is a hash collision that inflates a rare item into the top-K, so the structure is sized to keep the error small relative to the counts. Where an exact answer is required for a small candidate set, the candidates are counted exactly in a second pass over the events the window still retains.
:::

:::plain[In plain terms]
Out of billions of events, you want the top ten or hundred most common, such as the most clicked links. You cannot keep a count for every possible item, so the system keeps approximate counts that fit in memory and still finds the big ones. The list is very likely right at the top, which is all that matters.
:::

## Requirements

- Estimate the most frequent items in a stream.
- Bound memory, independent of how many distinct items appear.
- Merge counts from many shards into one list.
- Report the top-K for a tumbling window.
- Answer with a small error and a high probability.

Below the line: exact counts for a small candidate set. The stream is unbounded, so the structure must be sublinear in the number of distinct items. The top few are what matters; the long tail can be approximate.

## Core entities

- **Item:** the thing being counted, such as a url or a hashtag.
- **Sketch:** the bounded-memory structure holding approximate counts.
- **Heavy hitter:** an item whose count is above a threshold.
- **Window:** the time range the counts cover.

## API

```http
POST /v1/events   { "item": "u_9" }
GET  /v1/topk?k=10
```

```json
{ "items": [ { "item": "u_9", "count": 918273 } ] }
```

The event write updates the sketch for the current window. The read returns the top-K for that window, merged from the shards. A sketch cannot drop one old event, so the window is a tumbling one and the sketch is reset each period.

## High-level design

1. Events are partitioned across the stream by item.
2. Each shard keeps a local sketch and a candidate list of likely heavy hitters, updated per event.
3. A merge step combines the shard sketches and merges the candidate lists.
4. The top-K are taken from the merged candidates, with counts read from the merged sketch.
5. The list is published for the current window.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a stadium crowd and someone asked for the ten loudest chants. Listening to every single person is impossible, and you cannot write down every chant. So you keep a rough tally in a small notebook, and you ask a few people with sharp ears to each shout out what they think the loud ones are. When you compare the notebooks, the biggest chants stand out clearly. That is a top-K heavy hitters service: approximate counts that still find the few that matter.

The first idea is that you cannot count everything. There could be billions of distinct items, so keeping an exact count for each is impossible. Instead, a small fixed-size structure spreads counts across shared buckets, which means a count can be a little too high because of collisions, but it fits in memory no matter how many distinct items appear.

The second idea is keeping a shortlist of the likely big ones. As events arrive, the service remembers the items that look heavy, so at the end it only has to rank a small group instead of the whole stream.

The third idea is comparing notes. Each shard keeps its own rough tally, and the tallies can be combined cheaply, so the whole picture comes together without moving the raw events around.

The last idea is the kind of mistake this makes. The rough tally can occasionally push a rare item up because two items landed in the same bucket. So the structure is sized so that error stays small next to the real counts, and if you really need exact numbers for a handful of finalists, you count just those precisely on a second pass. The one idea: trade exactness for a bounded notebook, shortlist the likely winners, combine the notes, and size the error to stay small.
:::

The sketch is the design. A count-min sketch gives an approximate count per item in fixed memory, and a heap or a candidate list keeps the likely heavy hitters, so the top-K are found without storing every item. Merging sketches is cheap and associative, so shards combine into one view. The failure that bites is a hash collision that inflates a rare item into the top-K, so the structure is sized to keep the error small relative to the counts. Where an exact answer is required for a small candidate set, the candidates are counted exactly in a second pass over the events the window still retains, which is the standard two-pass refinement.

## Check yourself

:::check[Why does the sketch not store every item?]
A count-min sketch gives an approximate count per item in fixed memory. The top-K are found without keeping every item, and merging sketches is cheap and associative, but a hash collision can inflate a rare item, so the structure is sized to bound the error.
:::
