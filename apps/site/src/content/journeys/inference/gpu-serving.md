---
title: GPU serving and batching
last_reviewed: 2026-12-01
references:
  - Kwon et al., Efficient memory management for large language model serving (PagedAttention, vLLM)
  - Orca, continuous batching for transformer serving
---

The [[GPU]] is where the model runs, and serving it well is a scheduling problem. A single request rarely fills the chip, so the server runs many at once, and the whole game is keeping the expensive hardware busy without making any one user wait too long. It is the throughput-for-latency trade of a pipeline, applied to a chip that costs more than a house.

:::plain[In plain terms]
A GPU is built to do the same operation on a lot of data at once, so it is wasteful to run one request on it. A model server runs many requests together, in a batch, so the chip is never idle. The cost is that adding a request to the batch can make the others wait a little, so the server is always balancing how full to keep the chip against how long any one person waits.
:::

## The two phases

Serving a model is two different workloads:

- **Prefill.** Read the whole prompt in one pass. Compute bound, parallel, and it sets the time to first token.
- **Decode.** Produce one token, over and over, each token a full pass over the model. Memory bound, and it sets the tokens per second.

Tuning one does not tune the other, which is why the time to first token and the rate are two separate numbers.

## The API

```
POST /generate   { prompt, max_tokens, stream: true }
-> stream of tokens
```

Behind it, the server maintains a **batch** of in-flight sequences and a **[[KV cache]]** holding each one's attention state, the memory that makes decode cheap. The scheduling decision is how many sequences to run together and how to fit their caches in the limited GPU memory.

## Continuous batching

The old way was static batching: wait for a full batch, run it to completion, then start the next. It keeps the chip busy but makes short requests wait for long ones. **Continuous batching** keeps the batch full by adding a new sequence as soon as one finishes, token by token, so the chip stays busy and no request waits on an unrelated one. It is the single biggest serving optimization.

**PagedAttention** is the companion idea: the KV cache is stored in fixed-size pages with a table, the same idea as [[virtual memory]] in module 13, so memory is not wasted on padding and sequences can grow without guessing their length.

## Failure modes

- **Memory pressure.** The KV cache is the scarce resource; too many long sequences and the server must preempt, which stalls a request.
- **[[Head-of-line blocking]].** One very long request in a batch slows the rest; preemption and a length cap are the fixes.
- **[[Cold start]].** Loading a model into GPU memory takes seconds, which is why a warm pool and a gradual rollout matter.

## Where the time goes

Prefill and decode are the two long bars in the journey, and nothing upstream comes close. The GPU is the budget: keep it fed, batch to keep it busy, and accept that a faster clock on the network around it changes nothing. It is module 25, and it is the reason an inference product is a scheduling problem more than a maths one.
