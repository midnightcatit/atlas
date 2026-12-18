---
title: Bulkhead
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Michael Nygard, Release It!, Pragmatic Bookshelf, 2018
  - Microsoft, "Cloud Design Patterns", learn.microsoft.com/azure/architecture/patterns
  - Chris Richardson, "Bulkhead", microservices.io
---

A [[bulkhead]] isolates pools of resources, so one failing workload cannot exhaust the rest. The name comes from a ship: a flooded compartment does not sink the vessel. In software it is a separate pool of threads or connections per workload.

:::plain[In plain terms]
In plain terms, a bulkhead gives each workload its own pool of threads or connections, so one failing workload cannot exhaust the rest.
:::

## Requirements

- Keep one workload from consuming the resources the others need.
- Let a slow or failing path fail alone, not take the service with it.
- Size each pool by its own load, not the total.

## Core entities

- **Pool:** a set of threads or connections reserved for one workload.
- **Isolation boundary:** the line between one pool and another.
- **Saturation:** when a pool is full and new work waits.

## High-level design

Instead of one shared pool for every call, give each dependency or endpoint its own pool. A slow dependency can then fill only its own pool, and the other paths keep their capacity. A request that needs the slow dependency waits, but a request that does not is unaffected.

The cost is that idle capacity in one pool cannot serve another, so the pools must be sized with some headroom.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

One shared thread pool is the trap: a single slow dependency fills it, and every other call queues behind it, including health checks, so the service looks completely down. Separate the pools by dependency, tenant, or endpoint.

Isolate the health check and the critical path first, because those are the ones that must keep working when everything else is slow.

## Check yourself

:::check[Why does a bulkhead separate thread pools by dependency instead of sharing one pool?]
A single slow dependency fills a shared pool and every other call queues behind it, including health checks, so the service looks down. Isolated pools keep the health check and the critical path working when one dependency slows.
:::
