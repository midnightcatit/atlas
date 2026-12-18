---
title: Design search autocomplete
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Edward Fredkin, "Trie Memory", Communications of the ACM, 1960
  - Ziv Bar-Yossef and Naama Kraus, "Context-Sensitive Query Auto-Completion", WWW, 2011
  - Christopher D. Manning, Prabhakar Raghavan and Hinrich Schütze, Introduction to Information Retrieval, Cambridge University Press, 2008
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

Search autocomplete takes what a user has typed so far, a few characters, and returns a short ranked list of likely completions, fast enough to update between two keystrokes. It looks like a search box, but the query is the opposite kind: it matches a prefix, not a whole term, and has to answer in the gap between keystrokes.

:::plain[In plain terms]
As you type "distr", the box guesses "distributed systems" and a few others. The system stores prefixes with how often each is picked, so it can rank the guesses. The answer has to arrive in the few milliseconds before your next key, so it lives in memory, not on disk.
:::

## Requirements

- Return the top few completions for a prefix in a few milliseconds.
- Rank by popularity, so the likely completion is first.
- Keep the ranking fresh as queries change, without slowing the read.
- Handle a hot prefix without one node stalling.
- Degrade gracefully when a keystroke has no useful prefix.

Below the line: personalization, typo tolerance, and multi-language. The read is on every keystroke, so latency is the whole constraint. The ranking can lag reality by minutes; the answer cannot lag the typing.

## Core entities

- **Prefix:** the typed string, the key of the lookup.
- **Completion:** a full query string suggested for a prefix.
- **Score:** how often the completion is chosen, the ranking signal.
- **Prefix node:** a node in the prefix structure holding its top completions.
- **Query log:** the raw feed of accepted queries that updates the scores.

## API

```http
GET /v1/suggest?q=distr&limit=5
```

```json
{ "suggestions": [ { "text": "distributed systems", "score": 0.42 } ] }
```

The client debounces keystrokes, cancels an in-flight request when a new key arrives, and discards a response that arrives for a stale prefix, so the box shows the latest suggestion set.

## High-level design

1. Accepted queries flow into a [[distributed log]] as they happen.
2. A batch job aggregates counts and rebuilds the prefix index with fresh scores.
3. The index is published and loaded into memory on the serving nodes.
4. A keystroke hits the nearest node, which looks up the prefix and returns the top completions.
5. Hot prefixes are cached at the edge, so the same prefix is answered without a backend hop.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The structure is a trie or a prefix index held in memory, with each node caching its top completions so a lookup is a short walk, not a scan. Scores are updated offline from the query log, so the read path never writes. The index is sharded by prefix, and hot prefixes are replicated, because a single popular prefix can take most of the traffic. The failure that bites is a client with no debounce or cancellation: a fast typist fires a request per keystroke, the service floods, and the suggestions lag behind the typing. Debounce and cancel belong on the client, and the server caps the work per prefix.

## Check yourself

:::check[Why does the server cap work per prefix while the client debounces and cancels?]
A fast typist without debounce fires a request per keystroke and floods the service. Debounce and cancel on the client plus a per-prefix cap on the server keep the suggestions from lagging behind the typing, and hot prefixes are replicated.
:::
