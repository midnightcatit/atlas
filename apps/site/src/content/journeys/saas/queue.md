---
title: The queue and workers
last_reviewed: 2026-12-01
references:
  - Kleppmann, Designing Data-Intensive Applications, on message delivery
  - AWS SQS documentation, on at-least-once delivery
---

A queue is how a fast response hides slow work. The request handler writes a small message and returns; a pool of workers reads the message later and does the heavy job, whether that is sending ten thousand emails or building an export. The queue is also where the hardest question in the system lives: what happens when a job fails halfway.

:::plain[In plain terms]
The queue is a to-do list. The web request drops a task on the list and answers the user immediately; a worker picks the task up in the background and does it. The user gets a fast response, and the slow work still gets done.
:::

## The job

- Decouple a fast producer from a slow consumer.
- Absorb a spike: the queue grows, the workers drain it at their own pace.
- Retry a failed job, and move it aside after too many tries.

## Delivery guarantees, the real content

There are three, and the difference is everything:

| Guarantee | Meaning | Cost |
|-----------|---------|------|
| at most once | a job may be lost | fast, and wrong |
| at least once | a job may run twice | the usual choice, needs [[idempotency]] |
| exactly once | neither, in theory | hard, and usually a lie in a distributed system |

The practical answer is **[[at-least-once]] delivery with idempotent work**. The worker must be safe to run twice, which means the effect of a job is the same whether it runs once or five times: an upsert, not an increment, or a dedupe key.

## The API

```
// producer
queue.send({ type: 'export', campaignId, requestedBy })

// consumer
for (const msg of queue.receive()) {
  try { await handle(msg); queue.ack(msg); }
  catch (e) { queue.nack(msg); }   // redeliver, or route to a dead-letter queue
}
```

Two details matter. A message is only removed on **ack**, so a worker that dies mid-job causes a redelivery, which is why idempotency is required. And a **dead-letter queue** catches messages that keep failing, so one poison message does not block the line forever.

Kafka is the log-shaped relative: messages are kept for a window, many consumers can read the same stream, and the offset is the position, which is a different model for a different problem.

## Failure modes

- **Poison messages.** A job that always throws blocks the queue unless it is moved aside. The dead-letter queue is the answer.
- **Ordering.** Most queues do not guarantee order across partitions, so a job that depends on the previous one needs a key or a single partition.
- **Backlog.** If workers cannot keep up, the queue grows and jobs run late. The fix is [[autoscaling]] the worker pool on queue depth.

## Where the time goes

The enqueue is a fast write, under a millisecond in the journey. The job itself can be anything. The queue's job is to make sure the user never waits for it, which is the whole point: it moves a slow step off the request path and onto a worker that can take its time.
