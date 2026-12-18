---
title: Design a hotel booking system
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Booking.com Engineering, "Availability and Booking", 2020
  - Alex Xu, System Design Interview, Volume 2, 2022
  - Hector Garcia-Molina and Kenneth Salem, "Sagas", ACM SIGMOD, 1987
---

A hotel booking system searches availability and reserves rooms without double-booking. Availability is a date range per room type, and a search must answer for any range fast, while a reservation must lock a range so no two guests get the last room. The design is a fast availability index plus a reservation that holds the range until payment.

:::plain[In plain terms]
You search hotels for a few nights, pick one, and book. Two people may try to book the last room at the same moment, and only one may get it. Availability is searched constantly and changes slowly; a booking changes it, so the system holds the room while you pay and releases it if you do not.
:::

## Requirements

- Search availability for a date range, across many hotels.
- Reserve a room for the range, holding it during checkout.
- Guarantee a room is booked by at most one guest per night.
- Keep availability fresh as bookings and cancellations arrive.
- Handle a cancellation that frees the room again.

Below the line: pricing, loyalty, and overbooking policy. Search reads dominate and can be slightly stale; the reservation is the exact write. Availability shown can lag a moment; the booking cannot be wrong.

## Core entities

- **Hotel:** a property with room types and a calendar.
- **Room type:** a class of room with a count per date.
- **Availability:** the count per room type per date, the searchable index.
- **Reservation:** a hold on a room type for a date range, with an expiry.
- **Booking:** a confirmed reservation with a payment.

## API

```http
GET  /v1/hotels?city=...&from=...&to=...
POST /v1/reservations  { "room_type": "r_1", "from": ..., "to": ... }
```

```http
HTTP/1.1 201 Created
{ "reservation_id": "res_7", "expires_at": "..." }
```

The search returns available room types. The reservation holds the range; a checkout turns it into a booking, and an expiry frees it.

## High-level design

1. Availability is stored as a count per room type per date, indexed for search.
2. A search reads the counts for the requested range and returns only room types with a room free for the whole stay.
3. A reservation locks the room type for the range and checks room-level availability, so one room must be free for every night of the stay, not each night counted on its own.
4. If a room is free across the whole range, it is held and the nightly counts are decremented.
5. Checkout confirms the booking; an expiry or cancellation restores the counts.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Availability is a calendar of counts, and the search is a range read over it, served from a cache that can be a second stale. The reservation is the exact part: it locks the room type across the whole range, decrements each night, and returns a lease that expires. Holding the whole range atomically is what prevents two guests booking overlapping nights, and the lease means an abandoned checkout does not strand the room. The failure that bites is the multi-night, multi-room booking that spans services, such as a hotel plus a flight: it cannot be one transaction, so it runs as a [[saga]], with a compensating cancel if a later step fails, and the reservation is the compensation point.

## Check yourself

:::check[Why does the reservation lock the room type across the whole date range?]
Holding the whole range atomically is what stops two guests booking overlapping nights. The lease expires, so an abandoned checkout frees the room, and a booking that spans services runs as a saga with a compensating cancel.
:::
