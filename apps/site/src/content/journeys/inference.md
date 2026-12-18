---
title: AI, a prompt to a token
last_reviewed: 2026-12-01
references:
  - Dean, Norvig, and contributors, "Latency numbers every programmer should know"
  - Lewis et al., Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks
  - NVIDIA and vLLM documentation, for prefill, decode, and batching
---

A user sends a prompt and the model streams the answer back, a token at a time. The journey is short on the surface and deep underneath: a gateway, a retrieval step, and then a GPU that spends almost all of the time in two phases, reading the prompt and then writing the answer. It is the newest of the three journeys and the least like the other two, because the bottleneck is a piece of hardware you rent by the second.

:::plain[In plain terms]
A language model does not answer all at once. It reads your whole prompt, which is one heavy pass, then it produces the answer one token at a time, each token a separate pass over the model. The first token is slow and the rest are quicker but numerous, so the shape of the wait is a pause, then a steady stream. Everything else in the journey exists to keep a very expensive chip busy.
:::

## The picture

:::figure[diagram]

## The whole stack, in one picture

:::figure[stack]

The lit rungs are the application and the managed services, because the interesting work happens at the top of this stack, not the bottom. The GPU is a rung of its own, module 25, and it dwarfs the network and the storage beneath it.

## The request, step by step

:::figure[sequence]

The first four steps are the same plumbing a web app uses: authenticate, limit, route, retrieve. The retrieval step looks up context for the prompt, which is how a model is made to answer from your data instead of only from what it memorised. Then the two GPU steps dominate. Prefill reads the whole prompt in one pass and is compute bound; decode produces one token per pass and is memory bound, which is why the first token is slow and the stream is steady.

## Where the time goes

:::figure[latency]

The GPU bars are so much longer than everything else that they set the whole experience. The prefill is one heavy pass and the decode is many light ones, so a short prompt feels instant and a long answer takes as long as it has tokens. The retrieval step is the one worth caching, and the gateway and router are rounding error.

## What the services really are

- **The gateway and the router.** An [[api gateway]] authenticates and rate limits, and a router sends the request to a cluster with free capacity, the same load-balancing idea as the SaaS journey, aimed at expensive workers.
- **The vector store.** A [[vector store]] is a database that finds the nearest vectors to a query, so the model can be handed the paragraphs most likely to be relevant. That is [[retrieval augmented generation]], and underneath it is a similarity search over arrays, which is module 21's SIMD and cache work, not a language model.
- **The GPU.** A [[gpu]] is thousands of simple cores built for the same operation over a lot of data at once, which is what matrix multiply is. It is module 25, and it is the reason a model can run at all.
- **Batching.** The scheduler runs several requests through the model at once, so the expensive chip is never idle. It is the same throughput-for-latency trade as a pipeline in module 11, applied to a batch of users.

## Where this bites

- **The GPU is the budget.** Nothing upstream matters if the accelerator is idle or starved. Keep it fed, and batch to keep it busy.
- **Prefill and decode are different problems.** Prefill is compute bound and parallel; decode is memory bound and serial, token by token. Tuning one does not tune the other.
- **Retrieval is the cheap lever.** Caching a retrieval, or shrinking the context, costs far less than a bigger model and often helps more.
- **Latency is a stream, not a number.** The metric that matters is time to first token and tokens per second, two different shapes of patience, not one average.
