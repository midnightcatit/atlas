---
tier: working
domain: quant
kind: concept
related: [limit order book, market order, bid, ask]
last_reviewed: 2026-12-18
---

An order to trade only at a stated price or better, which rests in the book if it does not cross.

## In plain terms

:::plain[In plain terms]
A limit order names a price, and it will only trade at that price or a better one. A buy limit at 99.50 waits until someone is willing to sell at 99.50 or less; a sell limit at 100.50 waits until someone will pay that or more. If it cannot trade right away it rests in the book, sitting there until the market comes to it or the trader cancels it.
:::

## A concrete example

A trader posts a buy limit for 500 shares at 99.50. If the best ask is 100.01, the order does not cross and rests in the book, waiting. Overnight the price drifts down, and when a seller is willing to accept 99.50 the order fills. If instead the price rises away, the order never fills and the trader has missed the move, which is the trade of a limit order: you name your price and accept that you may not trade at all.

## Where you meet it

You meet limit orders in every exchange and trading app, where resting orders on both sides build the [[limit order book]]. A trader who posts a limit order and waits is a maker, providing liquidity; one who crosses the spread and trades at once is a taker, taking it. The tension between them, and the rules that decide who fills first when prices meet, are what a [[matching engine]] is built to resolve, and the study of it all is [[market microstructure]].

## Related terms

- [[limit order book]]
- [[market order]]
- [[bid]]
- [[ask]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
