---
title: The matching engine
last_reviewed: 2026-12-01
references:
  - Exchange matching engine design, in market microstructure texts
  - Nasdaq and CME protocol documentation
---

The [[matching engine]] is the heart of an exchange, and the component every trading system is ultimately talking to. It holds the order book, and its one job is to take an incoming order, find the resting orders it can trade against, and produce trades, in strict price and time priority, at a speed that other people are measuring in nanoseconds.

:::plain[In plain terms]
The order book is a list of everyone who wants to buy and everyone who wants to sell, at what price. The matching engine is the rule that decides who trades with whom. The rule is simple (best price first, and if prices tie, whoever got there first) and the whole machine is built to apply it fast and in the same order for everyone.
:::

## The data model

The book is two sides, each a price level:

- **Bids.** Buyers, sorted by price high to low.
- **Asks.** Sellers, sorted by price low to high.
- Each **price level** holds a queue of orders, in arrival order, so time priority is the queue order.

The best bid and best ask are the top of each side, and their difference is the spread. A limit order that crosses the spread trades against the other side; one that does not rests and joins a level.

## The API

An exchange exposes a small, fixed set of order actions:

```
new order      limit or market, buy or sell, price, quantity
cancel          remove a resting order by id
replace         cancel and re-add, which loses time priority
```

Behind them, the engine emits events the world reads:

```
accepted   the order entered the book
rejected   risk or limits refused it
traded     a fill, with price and size
cancelled  the order left
```

The engine also publishes a **market data** stream of every change, so participants can keep their own copy of the book.

## Determinism is the design

The engine must produce the same sequence of trades on every replica, or two copies of the book diverge and trades are wrong. That is why the design is a **[[sequencer]]** feeding a deterministic state machine: one total order of inputs, and the same output everywhere. It is the concurrency model of module 16, applied under a hard latency budget.

## The data structures

- A **sorted price level** array or tree, indexed by price, with the top updated in place.
- A **doubly [[linked list]]** per level, so cancel is O(1) from a stored pointer.
- An **id map**, so a cancel by order id finds its node directly.

The whole book is kept in cache, allocation is done up front, and a hot path does no allocation, no lock, and no branch it cannot predict. Modules 12, 21, and 23 are the reason.

## Where the time goes

A match is a handful of memory writes and a few comparisons: sub-microsecond on a tuned box. The latency people quote is never the engine alone; it is the round trip to it, through the network, the gateway, and the colocated link. The engine is the floor, and everything around it is the cost.
