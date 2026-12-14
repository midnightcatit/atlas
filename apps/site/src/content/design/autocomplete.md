---
title: Design autocomplete
last_reviewed: 2026-12-14
references:
  - Edward Fredkin, "Trie Memory", Communications of the ACM, 1960
  - Ziv Bar-Yossef and Naama Kraus, "Context-Sensitive Query Auto-Completion", WWW, 2011
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

Autocomplete takes what a user has typed so far, a few characters, and returns a short ranked list of likely completions, fast enough that the list updates between two keystrokes. It looks like a search box and the query is the opposite kind of query: a search matches whole terms, while autocomplete matches a prefix and has to answer in the gap between keystrokes. That budget is what decides the data structure, and the structure is a trie kept in memory and served at the edge.

:::plain[In plain terms]
When you type "rate l" into a search box and it suggests "rate limiter", the app looked up every query that starts with "rate l" and returned the most popular ones. It cannot scan a list of a billion queries on every keystroke, so it keeps a prefix tree, where each node is a prefix and its children are the next letters. Under each node it has already written down the top completions, so answering a lookup is a short walk down the tree and a read of a precomputed list. The counts behind the ranking come from logging every query people run and adding them up in batches, because the counts do not need to be right this second, and updating a huge tree on every keystroke would be far too much work.
:::

## Requirements

Functional:

- Given a prefix, return the top K completions, ranked by how likely each is.
- Rank by popularity, from historical query counts.
- Update the counts as new queries are logged, within minutes.
- Personalize, so a user's own history and trending terms can rise.
- Filter offensive and unsafe suggestions on the way out.
- Optionally handle a small typo, so "recieve" still suggests "receive".

Non-functional:

- Latency budget in the low milliseconds, because a lookup runs per keystroke.
- Read rate far above write rate; every keystroke is a read.
- Scale to hundreds of millions of distinct queries.
- Eventual freshness, so a new query can take minutes to surface.
- Availability that degrades gracefully, because a search box that shows nothing is annoying but a search box that stalls the page is worse.

Scale, as a worked example (all illustrative): a few billion queries logged a day, hundreds of thousands of autocomplete lookups a second at peak, and 500 million distinct query strings. The read rate is the number that shapes the design, and it is why the index lives in memory behind a cache rather than in the search cluster.

## The API

Two surfaces: suggest, and log.

```http
GET /v1/suggest?q=rate+l&limit=10
```

```json
{
  "suggestions": [
    { "text": "rate limiter", "score": 9.1 },
    { "text": "rate limiting algorithm", "score": 7.3 }
  ],
  "prefix": "rate l"
}
```

The client logs the query it actually ran, which is the input to the counts:

```http
POST /v1/log
Content-Type: application/json

{ "q": "rate limiter", "user_id": "u_42", "count": 1 }
```

The log call must be cheap and must never fail the page, so it is fire-and-forget into a queue, not a synchronous write.

## The data model

The index is a trie, and the trie is where the whole design lives.

```
node:     prefix (implicit in its path from the root)
children: char -> node
top_k:    [ (completion, score), ... ]    the precomputed top K for this prefix, sorted
```

The trie maps a prefix to its children, one per next character, so a lookup for "rate l" walks five nodes from the root and arrives at the node for the whole prefix. The important field is `top_k`: each node stores the top K completions for its own prefix, precomputed off the hot path. With that field, answering a query is the walk down the tree plus a read of a list that is already ranked, which is `O(len(prefix))` and touches no subtree. Without it, the service would have to explore the whole subtree under the prefix and merge, which is far too slow for a keystroke.

The counts behind `top_k` come from a query log, kept append-only:

```
query_log:  (query, count)   aggregated in batches, not per keystroke
```

The log is a stream, and a batch job aggregates it into counts every few minutes. Per-keystroke updates to a tree of hundreds of millions of nodes would be far too expensive and would make the index unstable, so the update is deliberately coarse. The trade is a few minutes of staleness for an index that stays cheap and stable.

## The high-level design

There are two loops: an offline loop that builds the index, and an online loop that serves it.

:::figure[tree-balance]

The build loop:

1. Queries are logged into a stream as they happen.
2. A batch job consumes the stream, aggregates counts by query string, and applies filters for unsafe terms.
3. A builder reads the counts and constructs a new trie, walking each query once and updating the `top_k` list on each node along its path.
4. When the new trie is ready, it is swapped in atomically, and the old one is retired.

The serve loop:

1. The client sends a prefix.
2. A router maps the prefix to the shard that owns it, by the leading characters.
3. The shard walks its trie to the prefix node and returns its `top_k`.
4. The service merges in any personal or trending terms, filters, takes the top K, and returns.

:::figure[scale-curve]

The build-then-swap is what keeps the index consistent. A trie that is being edited under live queries is a source of torn reads, so the builder builds a fresh immutable trie and swaps a pointer when it is done. A query sees either the whole old trie or the whole new one, never a half-built one.

## Scaling and the hard part

The hard part is serving from memory at keystroke latency while keeping a prefix index shardable and the counts fresh.

**Precompute against subtree walks.** The `top_k` field is the thing that makes the lookup cheap, and it costs memory: every node holds a small ranked list. The alternative, computing the top K on read by walking the subtree, is cheap in memory and impossible at keystroke latency, because a prefix like "a" has a subtree with millions of nodes. The precompute is the trade that makes the read a constant walk.

**Sharding a prefix index.** The trie is split across shards by prefix range, so the shard for "rate l" owns everything under "rate". The router sends a prefix to the right shard by its first characters. The danger is a short prefix like "r" that many users type: it is one shard's node and one shard's traffic, so short prefixes are the hot keys. The mitigations are to replicate the shards that hold short prefixes and to cache their results, since the top completions for "r" change slowly, which makes them a good cache fit.

**The hot cache.** The most common prefixes are asked millions of times and change rarely, so the top of the trie is cached. A managed cache holds these results in memory close to the user, and the store tier behind it is module 46, Managed data stores. The cache is invalidated when the trie is swapped, which is a few-minute event, not a per-request concern.

**Keeping counts fresh.** The batch aggregation runs every few minutes, so a query that suddenly trends is visible with a delay. A faster path can push a small set of trending terms into the merging step directly, so the very hot new queries surface before the next full rebuild. The trade is a second, faster index for a small set of terms.

**Personalization and the tail.** A user's own past queries are merged on top of the global list, read from a small per-user store. This is cheap because it happens after the trie lookup and touches only that user's history. Personalizing the whole ranking for everyone would multiply the work and is not what the merge does.

## Failure modes

- **A stale count.** A trending query is missing for the few minutes until the rebuild. The trending path narrows the gap, and the batch rebuild bounds it.
- **A hot short prefix.** A prefix like a single letter lands on one shard. It is replicated and cached, because the result is small and rarely changes.
- **An abusive query polluting the ranking.** A script logs a slur or spam a million times. The log path rate-limits per client, the aggregation filters unsafe strings, and an outlier count is capped so a single burst cannot dominate.
- **A shard down.** The prefixes it owns return no suggestions, and a replica serves them. The service degrades to a shorter list rather than an error, because an empty suggestion list is better than a broken search box.
- **A rebuild that goes wrong.** The new trie is built from a bad batch. Because it is swapped rather than edited, the fix is to swap back to the old trie, which still exists.
- **A slow merge.** The personal and trending merge runs after the lookup and must not slow it. It is bounded and on the service side, and a timeout drops the merge rather than delaying the answer.

## Trade-offs

The first trade is precompute against memory. Storing the top K at every node makes lookup a short walk and grows the trie by the size of those lists at every node. Computing them on read saves that memory and cannot meet the latency budget. The precompute wins because the read is the thing users feel.

The second trade is batch freshness against cost. Aggregating counts in batches is cheap and lags by minutes. Updating counts on every query is current and far too expensive at the read rate. Autocomplete does not need to be current to the second, so the batch wins.

The third trade is a global ranking against a personal one. The global list is one precompute shared by everyone and ignores who is typing. The personal list is more relevant and needs a per-user lookup and store. The design merges a cheap personal overlay onto the global list, which gets most of the relevance for a small fraction of the cost.

The alternative I did not pick is to serve suggestions from the search cluster itself, running a prefix query with a wildcard. It needs no separate index to build and it is far too slow and too expensive for a keystroke, because it scores candidates on every call. The trie is a purpose-built structure that answers the one question autocomplete asks, and the precompute is what makes that answer cheap.

## Where this leads

Autocomplete is module 32, Algorithms and data structures, for the trie and the prefix walk that turn a keystroke into a lookup; module 38, Distributed systems, for the sharding by prefix and the hot-shard handling that a short prefix forces; and module 46, Managed data stores, for the managed cache and store that hold the trie shards in memory near the user.
