---
title: The prompt cache
last_reviewed: 2026-12-02
references:
  - Kwon et al., Efficient memory management for large language model serving (PagedAttention, vLLM)
  - Anthropic and OpenAI prompt caching documentation
  - Attention is All You Need, Vaswani et al., on the attention mechanism
---

Serving a model, the most expensive work is the prefill: reading the whole prompt once, building the attention state for every token. When many requests share a long prefix, a system prompt, a document, a conversation, that work is repeated for nothing. The prompt cache stores the prefill so a shared prefix is paid for once.

:::plain[In plain terms]
Every request re-reads its prompt from the start, even if the start is identical to the last request. If a thousand users share the same long system prompt, the model reads it a thousand times. The prompt cache keeps the work from the last time, and reuses it when the beginning matches, so only the new part is read.
:::

## The job

- **Reuse the prefix.** Detect a shared prefix and skip its prefill.
- **Keep the state.** Hold the attention state (the [[kv cache]]) for the cached prefix, in [[GPU]] memory, keyed by the exact tokens.
- **Evict well.** GPU memory is the scarce resource, so the cache needs a policy, and a hit is worth far more than a general cache hit.

## The API

```
POST /generate   { prompt, cache_prefix: true }
```

The cache key is the exact token sequence of the prefix, not the string. This is the subtle part: the same text can tokenize differently depending on the tokenizer version and the surrounding tokens, so a cache hit requires a byte-for-byte prefix match, and a tokenizer change invalidates the whole cache.

## The data model

- **Prefix blocks.** The [[kv cache]] is stored in fixed-size blocks with a table, the same paging idea as [[virtual memory]] in module 13, so blocks can be shared between requests that share a prefix.
- **Reference counts.** A shared block is kept while any request holds it, and freed when the last one finishes.
- **A cache index.** A map from a token-prefix hash to the blocks, with an [[LRU]] eviction at the block level.

## Scaling and the hard part

The hard part is **memory**. The cache competes with the sequences being decoded for the same GPU memory, and caching a prefix that is never reused wastes the space another request needed. The design balances the two: cache the long, stable prefixes (system prompts, documents) with a high priority, and do not cache the small, unique ones. A cache hit turns a hundred-millisecond prefill into a few milliseconds of lookup, which is the whole reason it exists.

## Failure modes

- **Cache poisoning.** Two requests that share a prefix but not a tenant must not share state. Scope the cache by tenant, or the cache leaks one user's context into another's.
- **Stale cache.** A document is updated but the cached prefix is the old one. Key the cache on a content hash, so a change misses rather than serves stale state.
- **Cache thrash.** Prefixes just longer than a block boundary never align, so the cache never hits. Align the blocks to the natural boundaries.

## Where the time goes

A prompt-cache hit removes most of the prefill, which is the compute-bound phase and the time to first token. It does nothing for decode, which is memory bound and per token. The cache is a compute saver, not a latency saver for the whole response, and knowing which phase it helps is knowing when it is worth the memory.
