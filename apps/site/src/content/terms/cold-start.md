---
tier: working
domain: cloud
kind: concept
related: [warm start, serverless, provisioned concurrency, scale to zero]
last_reviewed: 2026-12-18
---

The delay when a platform must start a fresh copy of your code before it can answer the first request.

## In plain terms

:::plain[In plain terms]
On a [[serverless]] platform there is no machine sitting warm and waiting. When a request arrives and no copy of your function is running, the platform starts one fresh: it unpacks the image, loads the runtime, and only then runs your code. That start-up time is the [[cold start]], and it is added to the latency of the first request each time a new copy is created.
:::

## A concrete example

A small JavaScript function might cold start in about 200 milliseconds, while one on the JVM can take one to three seconds as the runtime warms up. Once the copy is running, later requests take ten to fifty milliseconds. When traffic spikes, the platform starts many copies at once, so the first requests to each new copy all pay the cold start, which is why a latency-sensitive service keeps some copies warm.

## Where you meet it

You meet cold starts in AWS Lambda, Azure Functions, Google Cloud Run and Cloudflare Workers. They show up as a slow first request after a quiet period, and they are the reason a service asks for [[provisioned concurrency]] to keep copies ready. The opposite is a [[warm start]], served by a copy that is already running. A platform that [[scale to zero|scales to zero]] saves money when idle, and pays for it with a cold start on the next request.

## Related terms

- [[warm start]]
- [[serverless]]
- [[provisioned concurrency]]
- [[scale to zero]]

## Used in

- [49 Compute](/cloud/cloud-compute)
