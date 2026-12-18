---
title: The app server
last_reviewed: 2026-12-01
references:
  - Google, Site Reliability Engineering, on stateless services
  - The Twelve-Factor App
---

The app server is where your code runs. It is a process that receives a request, authenticates it, does the work, and returns a response, usually by talking to a cache and a database. The single most important design decision about it is that it holds no state, because that is what lets you run ten of them and treat them as interchangeable.

:::plain[In plain terms]
The app server is your program, running on a machine, answering requests. If it remembers nothing between requests, you can kill it, restart it, or add ten more, and nothing breaks. If it remembers things in its own memory, you have to be careful forever about which server a user lands on.
:::

## The shape of a request

A typical request handler walks a fixed path:

1. Parse the request and check the [[tls]] and auth context.
2. Read the session, usually from [[redis]], to know who the user is.
3. Validate the input.
4. Read or write the database.
5. Hand slow work to a [[message queue]].
6. Serialize and return.

The handler's own arithmetic is almost never the cost. The cache read, the database read, and the serialization are, in that order.

## Statelessness is the point

The reason to keep the process stateless is horizontal scaling. If any server can serve any request, you can add servers behind the [[load balancer]] and the capacity grows. The moment a server holds state in its own memory, that state is a reason a request must come back to it, and the whole fleet becomes harder to run. Sessions, uploads, and locks belong in [[redis]] or the database, not in the process.

The exception is a local cache, which is allowed because losing it only costs a refetch, not correctness.

## The API surface

An app server exposes your routes, and the shape of those routes is the contract:

```
POST /api/campaigns        create a campaign
GET  /api/campaigns/:id    read one
POST /api/campaigns/:id/run  kick off the async fan-out
```

The interesting choices are in the verbs. A `POST` that does real work should return quickly and hand the work to a queue, so the response does not wait on the slow part. That is how a button that takes ten seconds becomes a button that takes fifty milliseconds.

## Failure modes

- **A slow dependency becomes your latency.** One unindexed query and every request waits on the database. Timeouts and a cache in front of it are the fixes.
- **A memory leak becomes a crash loop.** The process grows until the kernel kills it; the load balancer pulls it; the rest carry the load and grow faster.
- **A retry storm.** A client that retries hard turns a blip into an outage. Retries need a budget and jitter.

## Where the time goes

Same as the journey: the app server's own work is small, and it is waiting on the cache, the database, and the network. Profiling a handler usually finds ninety percent of the time below your code, in a library call that is a network round trip. That is module 15's process and module 18's network, not the arithmetic in the handler.
