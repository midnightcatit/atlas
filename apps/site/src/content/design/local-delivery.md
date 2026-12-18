---
title: Design a local delivery service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Gopuff Engineering, "Scaling Delivery", 2021
  - Uber Engineering, "H3: Uber's Hexagonal Hierarchical Spatial Index", 2018
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Amazon, "Amazon Flex", 2024
---

A local delivery service dispatches orders to nearby couriers and tracks them to the door. It combines two systems: a storefront that takes the order, and a dispatch that assigns a courier from a live pool. The courier moves, so the assignment must be made against current positions, and the delivery has a state that must survive a lost connection and a courier change.

:::plain[In plain terms]
You order from a nearby shop, and the system finds a courier close by to pick it up and bring it. Couriers move, so the system tracks who is free and where. Once assigned, the order has a state, from accepted to picked up to delivered, that everyone follows.
:::

## Requirements

- Take an order with a pickup and a drop-off.
- Assign a nearby available courier, balancing distance and load.
- Track the delivery through a state machine.
- Update courier positions as they move.
- Handle a reassignment when a courier drops out.

Below the line: batching multiple orders per courier, eta prediction, and tips. Positions are ephemeral; the order is durable. Assignment latency and a fair distribution of work are the constraints.

## Core entities

- **Order:** a pickup, a drop-off, and a state.
- **Courier:** a live position, an availability, and a current load.
- **Assignment:** the link between an order and a courier.
- **Delivery state:** requested, assigned, picked up, delivered, or failed.

## API

```http
POST /v1/orders   { "pickup": ..., "dropoff": ... }
PUT  /v1/couriers/{id}/location  { "lat": ..., "lng": ... }
```

```http
HTTP/1.1 201 Created
{ "order_id": "o_9", "courier_id": "c_2", "eta_s": 900 }
```

The order returns an assignment and an eta. The courier's location updates overwrite its position in the live index.

## High-level design

1. The order is written durably with state `requested`.
2. The dispatcher looks up available couriers near the pickup.
3. It scores candidates by distance, current load, and direction.
4. It offers the order; on accept, the state moves to `assigned`.
5. Location updates drive eta and progress; a timeout triggers reassignment.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The design has two layers with different durability needs. Courier positions are a live index in memory, keyed by a spatial cell, because they change every few seconds and losing one is harmless. The order is a durable record, because losing one mid-delivery is the failure that matters. Assignment is an offer: the courier accepts, a timeout returns the order to the pool, and the accept marks the courier busy in the same step, so a second order cannot be offered once the first is taken. The failure that bites is the assignment race, two dispatchers offering the same courier, so the offer takes a short [[distributed lock]] on the courier.

## Check yourself

:::check[Why are courier positions kept in memory while the order is durable?]
A position changes every few seconds, so a durable store would be pure write amplification and losing one is harmless. Losing an order mid-delivery is the failure that matters, so the order is the durable record and the offer takes a short lock on the courier.
:::
