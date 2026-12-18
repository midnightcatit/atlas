---
title: The API gateway
last_reviewed: 2026-12-01
references:
  - Rate limiting and token bucket algorithms
  - Google, Site Reliability Engineering, on admission control
---

The [[API gateway]] is the front of a model service, and it is on the hot path of every request. It authenticates the caller, enforces a [[rate limit]], checks the request is admissible, and routes it to a cluster with capacity. It is the same job the SaaS [[load balancer]] does, with two additions that matter for a model: a budget per caller, and the decision of which expensive worker gets the work.

:::plain[In plain terms]
The gateway is the front desk for the model. It checks who you are, how much you are allowed to ask for, and whether the service is currently taking work, before it points you at a machine. Because the machine behind it is expensive, the gateway's real job is deciding who gets to use it.
:::

## The job

- **Authentication.** Validate the API key or token, and attach the caller's identity.
- **Rate limiting.** Enforce a budget, usually per second and per minute, with a [[token bucket]].
- **Admission control.** Shed load when the cluster is full, with a fast 429 rather than a slow timeout.
- **Routing.** Send the request to a cluster with free capacity, and stream the response back.

## The API

```
POST /v1/completions   { model, messages, stream: true }
POST /v1/embeddings    { model, input }
GET  /v1/models
```

The interesting header is the budget: the gateway tracks tokens per caller and returns `429 Too Many Requests` with a `Retry-After` when the bucket is empty. It also sets the request id, which ties every log line and every downstream call back to one request.

## Rate limiting

The common algorithm is a **token bucket**: each caller has a bucket that refills at a fixed rate, and each request costs a token. It allows a short burst (the bucket depth) while bounding the long-run rate (the refill). The counter lives in [[redis]] so it is shared across gateway instances, and the `INCR` with an expiry is the whole implementation.

## Admission control

A model cluster has a hard capacity: so many concurrent sequences on so many GPUs. When it is full, the choices are to queue (adds latency), to shed (reject fast), or to degrade (a smaller model). The gateway is where that policy lives, and the right default is a fast, clear rejection, because a queued request that eventually times out is worse for everyone than a prompt no.

## Failure modes

- **A hot key.** One caller floods the gateway and, if the limit is per key, their neighbours are fine; if it is shared, everyone suffers. Per-key limits are the fix.
- **A [[thundering herd]] on a cold cluster.** A new model version pulls all traffic at once. Gradual rollout and a warm pool prevent it.
- **A burst queue that turns into a timeout.** Queue with a deadline, and reject rather than pile up.

## Where the time goes

Auth and rate limiting are a keystroke, a couple of milliseconds in the journey, and the true cost is behind the gateway, on the [[GPU]]. The gateway's job is not to be fast itself, it is to protect the expensive thing behind it and to fail fast when it cannot serve the request.
