---
title: Design a ticketing system
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Ticketmaster, "Engineering the Ticketmaster Marketplace", 2019
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
  - Betsy Beyer et al., Site Reliability Engineering, O'Reilly, 2016
---

A ticketing system sells a seat to exactly one buyer under a flash crowd. When tickets go on sale, millions of people hit the same event and want the same few seats. The design prevents double-selling without serializing all traffic, so it holds a seat for a short time while the buyer pays.

:::hurry[In a hurry]
A ticketing system sells a seat to exactly one buyer under a flash crowd. When tickets go on sale, millions of people hit the same event and want the same few seats. The design prevents double-selling without serializing all traffic, so it holds a seat for a short time while the buyer pays. The design separates the approximate read from the exact write. Availability is served from a cache and may be a second stale, which is fine because the hold is what reserves the seat. The hold is a lease, not a lock held forever: it expires, so a buyer who abandons checkout does not strand a seat. The seat state lives in a store that takes the hold atomically, so two buyers cannot hold the same seat, and the sale commits only when payment succeeds. The failure that bites is the flash crowd: if every viewer hits the inventory, the store melts, so a virtual queue fronts the on-sale and lets a bounded number of buyers through.
:::

:::plain[In plain terms]
When concert tickets go on sale, a huge crowd arrives at once, and no two people may buy the same seat. The system reserves a seat for you for a few minutes while you pay, and if you do not finish, it goes back to the pool. Most traffic never touches the seat inventory.
:::

## Requirements

- Show an event's seats and their availability.
- Hold a chosen seat for a buyer during checkout.
- Guarantee a seat is sold to at most one buyer.
- Survive a flash crowd at the on-sale moment.
- Release a hold when checkout fails or times out.

Below the line: queueing, pricing tiers, and resale. The read is heavy but can be cached and approximate; the write is the seat allocation, and it must be exact. Availability shown can lag by a moment; the sale cannot be wrong.

## Core entities

- **Event:** a show with a set of seats and a sale start time.
- **Seat:** a specific place, with a status of available, held, or sold.
- **Hold:** a short lease on a seat for one buyer, with an expiry.
- **Order:** a purchase that turns holds into sales.

## API

```http
POST /v1/events/{id}/holds   { "seats": ["A12","A13"] }
POST /v1/orders              { "hold_id": "h_7", "payment": ... }
```

```http
HTTP/1.1 201 Created
{ "hold_id": "h_7", "expires_at": "..." }
```

The hold is a lease with an expiry. The order converts the hold to a sale; if the lease expired, the order fails and the seat is free again.

## High-level design

1. The event page reads seat availability from a cache, which can lag slightly.
2. A hold request takes a short [[distributed lock]] on the requested seats.
3. If all seats are free, they are marked held with an expiry and the hold is returned.
4. Checkout runs payment; on success, the hold becomes a sale only if it is still live, committed in one step with the payment.
5. An expiry sweeper releases holds whose checkout never completed; if a payment lands after its hold expired and the seat was resold, the order fails and the charge is refunded.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a box office for a concert that is about to go on sale to a huge crowd. No two people may end up with the same seat, and at the on-sale moment millions tap at once. The trick is that the crowd mostly just looks; only a few dozen actually try to buy at any moment, and the seat is held for a buyer only briefly while they pay. That is a ticketing system.

The first idea is splitting the look from the buy. Showing which seats are open is read constantly and can be a little behind, because a glance at availability is harmless. The actual reservation is the exact part. Keeping those two apart means a flood of browsers never lands on the careful machinery.

The second idea is a hold that expires. When a buyer picks a seat, it is set aside for them for a few minutes, not forever. If they finish paying, it becomes theirs. If they wander off, the hold runs out and the seat returns to the pool, so one slow buyer cannot freeze a seat for everyone.

The third idea is taking the hold in one motion. Two buyers must never hold the same seat, so the store reserves it in a single step, with no gap where both could slip in. The sale itself only counts once the payment succeeds, and it is recorded in the same step as the payment, so a seat is never sold and refunded at the same time.

The last idea is the wall of traffic at the on-sale. If every viewer hit the inventory at once, the store would melt, so a waiting line stands in front and lets a measured number of buyers through at a time. The one idea: let the crowd browse freely, hold a seat briefly and atomically, and sell it only when the money arrives, behind a line that keeps the rush off the inventory.
:::

The design separates the approximate read from the exact write. Availability is served from a cache and may be a second stale, which is fine because the hold is what reserves the seat. The hold is a lease, not a lock held forever: it expires, so a buyer who abandons checkout does not strand a seat. The seat state lives in a store that takes the hold atomically, so two buyers cannot hold the same seat, and the sale commits only when payment succeeds. The failure that bites is the flash crowd: if every viewer hits the inventory, the store melts, so a virtual queue fronts the on-sale and lets a bounded number of buyers through.

## Check yourself

:::check[Why is a seat held by a lease rather than a lock held forever?]
The lease expires, so a buyer who abandons checkout does not strand a seat. The store takes the hold atomically so two buyers cannot hold the same seat, the sale commits only when payment succeeds, and a virtual queue fronts the flash crowd.
:::
