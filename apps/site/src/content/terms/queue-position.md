---
tier: working
domain: quant
kind: concept
related: [price-time priority, limit order book, matching engine, fifo]
last_reviewed: 2026-12-18
---

Your place in line at a price level, which decides whether you fill before the orders behind you.

## In plain terms

:::plain[In plain terms]
In an order book every resting order at a price sits in a queue. Your [[queue position]] is how many orders are ahead of you. When a trade happens at that price, the orders at the front of the queue fill first, so a better position means a higher chance of trading. Losing your place, by cancelling and re-adding, can cost you the fill.
:::

## A concrete example

You rest a buy order for 100 shares at 100.00 when 400 shares are already ahead. A sell order for 300 shares arrives and fills the 400 ahead but stops short, so you get nothing and move to the front of the queue. If a sell for 500 arrives instead, the 400 ahead trade and 100 of yours trades, and you are back at the front. Traders track this closely because it decides fills under [[price-time priority]].

## Where you meet it

You meet queue position in any market with an order book under price-time priority, and in the low-latency strategies built to win it: colocated systems, order-book feeds such as [[ITCH]], and cancel-replace logic that tries to keep a place. It also appears in matching-engine code as the per-level [[FIFO]] list. This rule belongs to [[market microstructure]], the study of how the order book behaves.

## Related terms

- [[price-time priority]]
- [[limit order book]]
- [[matching engine]]
- [[fifo]]

## Used in

- [Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
