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

:::hurry[In a hurry]
A local delivery service dispatches orders to nearby couriers and tracks them to the door. Courier positions change every few seconds and losing one is harmless, so they live in a live spatial index; the order is durable, because losing one mid-delivery is the failure that matters. Assignment is an offer, not an assignment, with a timeout that returns the order to the pool, so a courier who drops out does not strand a delivery. The failure that bites is the assignment race: two dispatchers offer the same courier two orders at once, and without a short lock on the courier both are accepted and one delivery is stranded. The accept marks the courier busy in the same step, so a second order cannot be offered once the first is taken. The trade-off is that a short lock and a timeout add a little coordination, which is what keeps one courier from being promised twice.
:::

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


:::beginner[Like I'm new]
A local delivery service takes an order, finds a courier near the pickup, and hands the order to them, then follows it until it reaches the customer. The hard part is not finding a courier, it is making sure one courier is not handed two orders at the same time, and that an order is not lost when a courier drops out.

The way it holds up is to treat two kinds of information differently. Where the couriers are changes constantly and it does not matter if one position is a few seconds old, so those live in a fast, disposable index. The orders, on the other hand, must never be lost, so each one is stored durably and moves through a series of clear states, from placed to picked up to delivered.

Handing an order to a courier is a two-step dance. The system offers the order to a courier, and the offer expires after a short time, so if the courier does not take it the order goes back to the pool for someone else. To stop two dispatchers from offering the same courier two orders at once, the offer takes a brief hold on the courier, and accepting marks the courier busy in the same step, so a second order cannot slip in. Think of a taxi dispatcher putting a passenger with the nearest free cab: the cab is marked busy the moment it is assigned, and if it does not answer, the passenger goes back in the queue. The one idea to carry: keep positions loose and orders durable, offer with a timeout, and hold the courier while the offer stands.
:::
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
