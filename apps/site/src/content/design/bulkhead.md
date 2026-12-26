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

:::hurry[In a hurry]
A bulkhead gives each workload its own pool of threads or connections, so one that misbehaves cannot consume the pool the others need. The name is from a ship: a flooded compartment does not sink the vessel. In software the isolation is by dependency, by tenant, or by endpoint, so a slow path can exhaust only its own slice. The shape to isolate first is the health check and the critical path, because those must keep working when everything else is slow. The failure that bites is a single shared pool: one slow dependency fills it, and every other call, including the health check, queues behind it, so the service looks completely down. The trade-off is real and easy to forget. Idle capacity in one pool cannot serve another, so each pool needs its own headroom and the total is larger than one shared pool would need. That is the price of containment, and sizing each pool by its own load is the discipline it demands.
:::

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


:::beginner[Like I'm new]
A bulkhead is a wall that keeps one problem from spreading to everything. The word is from ships: a hull is divided into compartments, so a leak floods one compartment and the ship still floats. In a service, the compartments are separate pools of threads or connections, one pool for each kind of work.

Here is the problem it solves. A service makes calls to other services, and it has a fixed number of workers to make those calls. If all the workers come from one shared supply, and one slow dependency starts taking a long time, the workers sent to it get stuck waiting. Soon every worker is stuck, and calls that had nothing to do with the slow dependency cannot be made at all. Even the check that asks whether the service is healthy is stuck, so the whole system looks dead.

Give each dependency its own small supply of workers instead. Now a slow dependency can fill only its own supply, and the calls that use other dependencies carry on. The cost is that a quiet pool sits partly idle while a busy pool wishes it could borrow that capacity, so the pools have to be sized a little generously. Think of checkout lanes in a shop: if every shopper had to queue in one line, one slow customer would hold up the whole shop, so each till has its own short line. The one idea to carry: split the shared resource, and let one slow path fail alone.
:::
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

:::quiz[What does a bulkhead prevent?]
+ One slow dependency from consuming the shared capacity every other call needs
- The dependency from failing
- Retries from happening
! Isolating pools per dependency keeps a slow one from filling the pool the health check and the critical path rely on.
:::
