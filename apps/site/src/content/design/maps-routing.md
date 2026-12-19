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

:::hurry[In a hurry]
Maps routing computes a route over a huge road graph with live traffic. A naive shortest-path search over hundreds of millions of nodes is far too slow, so the graph is preprocessed into an overlay of shortcuts and a query explores thousands of nodes instead of millions. The graph is partitioned by region, so a query reads only the regions it crosses. Traffic is applied as a bounded weight adjustment, and the overlay is rebuilt on a slow cycle, because a shortcut depends on the weights it was built from. The failure that bites is a traffic shift that invalidates the overlay, so routes degrade until the next rebuild, which means a route can be stale by up to one rebuild interval. The trade-off is freshness for speed: the overlay is what makes an instant answer possible, and the slow rebuild is the price of keeping it roughly true. A shorter rebuild cycle keeps routes fresher, at the cost of reprocessing the graph more often.
:::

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


:::beginner[Like I'm new]
A maps routing service answers the question, what is the quickest way from here to there. It has a map of roads, with intersections as points and roads as connections between them, and the answer is a path through that map. The catch is the size: a country's road network has hundreds of millions of points, and searching all of them for every request would be far too slow.

The way to make it fast is to prepare the map ahead of time. The service builds a smaller map of important shortcuts, so a long trip can hop between major junctions instead of visiting every small street. When someone asks for a route, the search uses this smaller map and looks at a few thousand points instead of millions. The map is also split into regions, so a query only reads the regions the trip passes through, not the whole country.

Live traffic is layered on top by adjusting how long each road takes, and the prepared shortcuts are rebuilt on a slow schedule, because a shortcut was chosen based on the traffic at the time it was built. If traffic shifts a lot before the next rebuild, some routes are a little worse than they could be, which is the price of answering instantly. Think of planning a long drive with a motorway atlas: the main routes are already drawn, so you plan quickly, and you only update it when the roads change. The one idea to carry: prepare a smaller map of shortcuts, read only the regions you cross, and rebuild it slowly.
:::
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
