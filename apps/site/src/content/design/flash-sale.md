---
title: Design a flash sale
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
  - Betsy Beyer et al., Site Reliability Engineering, O'Reilly, 2016
  - Alibaba, "11.11 Shopping Festival", 2020
---

A flash sale sells limited stock to a stampede without [[overselling]]. A small quantity goes on sale at a known instant, and a crowd far larger than the stock arrives at once. The design decides the winners exactly, so it holds stock in memory and decrements it atomically, and sheds the traffic it cannot serve.

:::plain[In plain terms]
A store puts a hundred phones on sale at noon, and a million people click at once. Only a hundred can win, and no phone may be sold twice. The system counts down the stock in fast memory and turns most of the crowd away with a clear message, instead of letting every request reach the slow database.
:::

## Requirements

- Sell a fixed quantity of an item to exactly that many buyers.
- Survive a crowd many times the stock size.
- Never oversell: a unit is sold to one buyer.
- Give a clear answer fast, win or lose.
- Keep the checkout correct even when it is slow.

Below the line: fair queueing, anti-bot checks, and per-user limits. The decisive read and decrement is the whole design; the checkout can be asynchronous. Turning traffic away early is a feature, not a failure.

## Core entities

- **Item:** the sale item with a stock count and a start time.
- **Stock counter:** the remaining quantity, held in memory.
- **Reservation:** a buyer's claim on one unit, valid for a short time.
- **Order:** the checkout that turns a reservation into a sale.

## API

```http
POST /v1/sales/{id}/reserve   { "user": "u_9" }
```

```http
HTTP/1.1 200 OK
{ "reservation_id": "r_7", "expires_at": "..." }
```

```http
HTTP/1.1 409 Conflict
{ "reason": "sold_out" }
```

The reserve decrements the stock atomically and returns a reservation or a sold-out answer. The reservation expires, so an abandoned checkout returns the unit.

## High-level design

1. At the start time, the stock count is loaded into memory.
2. A reserve runs an atomic check-and-decrement that succeeds only while stock remains, so a rejected request never drives the count below zero.
3. On success, the reservation is written durably with an expiry before success is returned; otherwise sold out is returned fast.
4. Checkout moves the reservation to a paying state the sweeper cannot release, and to sold on success; a failed payment returns it to live so an expiry can release it.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The decisive step is a check-and-decrement of an in-memory counter in one atomic step, done in [[redis]] with a Lua script, so the count never goes below zero and one unit goes to one buyer. Most requests get a fast no. The reservation is a lease: it expires, so a buyer who abandons checkout does not hold stock forever. The failure that bites is the stampede: if every request reaches the inventory, the store melts, so the design sheds load at the front, returns sold out as soon as the counter is zero, and never lets the losing crowd into the checkout path. The database sees only the winners, a small fraction of the traffic.

## Check yourself

:::check[Why is the check-and-decrement done in one atomic step in memory?]
It keeps the count from going below zero and gives one unit to one buyer under a stampede. The reservation is a lease that expires, so an abandoned checkout does not hold stock forever, and the database only ever sees the winners.
:::
