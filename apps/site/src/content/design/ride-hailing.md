---
title: Design a ride-hailing service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Uber Engineering, "H3: Uber's Hexagonal Hierarchical Spatial Index", 2018
  - Uber Engineering, "How Uber Scales", 2017
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
---

A ride-hailing service matches riders to nearby drivers and tracks trips in real time. The hard part is location: drivers move constantly, so their positions are a firehose of updates that must be indexed by where they are, and a rider's request must find the closest few drivers within a second. The design is a fast spatial index over live positions, plus a matching step and a trip state machine.

:::plain[In plain terms]
You tap for a ride, and the app finds drivers near you right now. Drivers report their position every few seconds, so the system keeps a constantly changing map of who is where. Matching picks the best nearby driver, and then the ride is tracked from pickup to drop-off.
:::

## Requirements

- Drivers report their location every few seconds.
- A rider requests a ride and gets the nearest available driver.
- Track a trip in real time from accept to drop-off.
- Keep the driver index fresh, since positions change constantly.
- Handle a dense city where millions of updates arrive each second.

Below the line: pricing, driver ratings, and pooling. Positions are ephemeral and overwritten, so they live in memory, not a durable store. Matching latency is the constraint; a stale position is worse than a slightly distant driver.

## Core entities

- **Driver:** a live position and an availability state, updated frequently.
- **Rider:** a request with a pickup location and a destination.
- **Trip:** a state machine from requested to accepted to in-progress to complete.
- **Cell:** a spatial bucket, such as a hexagon, holding the drivers inside it.

## API

```http
PUT  /v1/drivers/{id}/location   { "lat": 37.77, "lng": -122.42 }
POST /v1/rides                   { "pickup": ..., "dropoff": ... }
```

```http
HTTP/1.1 201 Created
{ "ride_id": "r_9", "driver_id": "d_2", "eta_s": 240 }
```

The location update overwrites the driver's cell entry. The ride request returns a matched driver and an eta, or stays pending.

## High-level design

1. Drivers push location updates to the location service.
2. Each update writes the driver's new cell entry and removes the entry in the cell it just left, so a driver is never in two cells at once.
3. A rider's request looks up the cells around the pickup for available drivers.
4. The matcher ranks candidates by distance and eta and offers the ride.
5. Trip state is written durably, so a crash does not lose an in-progress ride.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The location index is the design, and it is a spatial hash: the map is cut into cells such as hexagons, and a driver's position is stored under its cell, so a nearby search reads a few cells, not the whole fleet. Positions live in memory, because they are overwritten every few seconds and a durable store would be pure write amplification. The failure that bites is a hot city cell: a downtown area with a million drivers lands on one shard, so cells are split finer as density rises. Matching and trip state are separate: the index is best-effort, but a trip is a durable record with a state machine, because losing a trip mid-ride is a real failure.

## Check yourself

:::check[Why do driver positions live in memory while a trip is durable?]
A position is overwritten every few seconds, so a durable store would be write amplification and the index is best-effort. Losing a trip mid-ride is a real failure, so a trip is a durable record with a state machine, kept separate from the location index.
:::
