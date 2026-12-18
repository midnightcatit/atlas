---
title: B2B SaaS
last_reviewed: 2026-12-01
references:
  - Dean, Norvig, and contributors, "Latency numbers every programmer should know"
  - Google, Site Reliability Engineering, the request path chapters
  - AWS documentation for S3, ElastiCache, and SQS, for what the services are underneath
---

A marketer clicks **run campaign** in a browser. Two demands pull against each other: it has to feel instant, and it has to be right, which means the click has to survive a network that can drop, a server that can be busy, and a database that can be slow. This is the journey of nearly every web product, followed from the electricity in the silicon to the frame on the screen.

:::plain[In plain terms]
When you click, your browser does not talk to the company's computer directly. It asks a chain of helpers: one to turn the name into an address, one to serve static files from nearby, one to spread the load, and only then the application that knows about your campaign. Each helper is a place a delay or a failure can hide. Following the click through the whole chain is how you learn where the time goes.
:::

## The picture

:::figure[diagram]

## The whole stack, in one picture

:::figure[stack]

The lit rungs are where a web request spends its time. The bottom of the ladder, the silicon and the kernel, is mostly hidden behind the [[managed service|managed services]] on top, but it is still there, and it still sets the floor: a database read is a network round trip to a process that faults pages, and a [[page fault]] is a trip to the hardware underneath.

## The request, step by step

:::figure[sequence]

Read the sequence as a chain of trust. The browser cannot reach the app server until DNS has answered and [[TLS]] has been negotiated. The app server cannot answer until it has read the session (often from [[redis]]), loaded the campaign row from the database, and decided which work to do now and which to hand to a [[message queue]] for later. Three of those steps, the DNS lookup, the TLS handshake, and the render, happen for reasons the application code never sees.

## Where the time goes

:::figure[latency]

Three bars dominate, and none of them is the application's own arithmetic. The DNS lookup is a cold miss, and a warm one is nearly free, which is why the first request to a service is the one to measure. The render is a fixed cost per frame that you pay whether or not the data arrived quickly. The database read is the one the application controls, and the one worth tuning with an index or a cache. Everything else is rounding error against these three.

## What the managed services really are

The names are new; the mechanisms are not. Each one is the spine, wrapped in a service:

### Object storage, S3 and GCS

[[object storage]] is a name for a fleet of servers with disks and a network. When you write an object, bytes cross a network card, land on a disk on some machine, and a metadata service records where. It is cheap and durable and slow to search, which is why it holds exports, images, and logs, not the row you are reading on a page. Underneath, it is modules 14 and 18: a disk, a bus, and a protocol.

### The cache, Redis

[[redis]] is one process with a [[hash table]] and a single-threaded loop, kept in memory so a lookup is a memory access, not a disk read. It is fast because it is simple and because it holds only what it can fit. Underneath, it is modules 12 and 15: a cache, and a process the kernel schedules.

### The database and the warehouse

The application reads and writes rows in a database like Postgres, a process that keeps its data on a disk and its hot pages in memory. Analytics run on a [[warehouse]] like Snowflake instead, which is columnar files in object storage plus compute rented by the second, built for scanning history rather than serving one row. Underneath both is modules 12 and 14: the [[memory hierarchy]] and the disk.

### The queue

A [[message queue]] is a buffer that lets the app answer the user now and do the slow work later. The bytes are written to a log on a disk and read back by a consumer, which is why a queue turns a slow job into a fast response and a background task.

## Where this bites

- **The first request is the slow one.** DNS and TLS are cold; measure the cold path, not the warm one from your laptop.
- **Caching is the first optimization.** A cache in front of the database removes the most expensive bar in the chart, and it is usually a configuration change, not a rewrite.
- **Push work to a queue.** The user does not need the export done before the response; the queue is how you keep the response fast without losing the work.
- **The floor is the hardware.** However many services you stack, a read is still a network hop to a process that faults pages. Module 12 sets the floor, module 15 explains the process, module 18 the hop.
