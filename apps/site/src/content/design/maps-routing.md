---
title: Design maps routing
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Google Research, "Contraction Hierarchies", 2008
  - Bing Maps, "Custom Route Algorithms", 2015
  - OpenStreetMap, "The Open Database of the World", 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

Maps routing computes routes over a huge road graph with live traffic. The graph has hundreds of millions of nodes, and a naive shortest-path search over it is far too slow for a query that must answer in milliseconds. The design preprocesses the graph so a route query explores a tiny fraction of it, then adjusts edge weights with live traffic.

:::plain[In plain terms]
A map app finds the fastest way from A to B. The road network is enormous, so searching all of it would take too long. Instead the map is prepared in advance so a query only looks at the roads that could matter, and the current traffic slows or speeds the edges it does look at.
:::

## Requirements

- Store a road graph with hundreds of millions of edges.
- Answer a shortest-path query in milliseconds.
- Adjust for live traffic, so a jam changes the route.
- Support turn restrictions and one-way streets.
- Recompute as the graph and traffic change.

Below the line: alternative routes, multi-stop trips, and public transit. The graph is mostly static, so the cost is preprocessing, done offline. A slightly suboptimal route is fine; a slow query is not.

## Core entities

- **Node:** a road intersection or point.
- **Edge:** a road segment, with a length and a speed.
- **Weight:** the cost of an edge, updated by traffic.
- **Overlay:** the preprocessed graph that speeds a query.

## API

```http
GET /v1/route?from=37.77,-122.42&to=37.80,-122.40
```

```json
{ "distance_m": 5200, "duration_s": 640, "path": [ ... ] }
```

The query gives two points, which are snapped to the nearest graph nodes. The result is a path with a distance and a duration under current traffic.

## High-level design

1. The road graph is ingested from map data and cleaned.
2. A preprocessing step builds an overlay that shortcuts the graph, done offline.
3. Live traffic updates edge weights on a short cycle.
4. A query runs a bidirectional search over the overlay, exploring far fewer nodes.
5. The path is reconstructed and returned with a duration.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Preprocessing is the whole trick. A contraction hierarchy or a similar overlay adds shortcuts so a query only touches the top of the hierarchy, turning a search over millions of nodes into one over thousands. The graph is partitioned by region, so a query reads only the regions it crosses. Traffic updates the edge weights, and the overlay is rebuilt on a fixed interval, because a shortcut depends on the weights it was built from. The failure that bites is a traffic update that invalidates the overlay: a shortcut built before a jam keeps the old cost until the next rebuild, so a route can be stale by up to that interval.

## Check yourself

:::check[Why does a traffic update make a precomputed route stale?]
A shortcut in the overlay was built from the edge weights, so a jam that changes those weights keeps its old cost until the overlay is rebuilt on its interval. A route can be stale for up to that interval, which is the known limit of the design.
:::
