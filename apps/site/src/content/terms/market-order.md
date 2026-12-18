---
tier: working
domain: quant
kind: concept
related: [limit order, slippage, liquidity, spread]
last_reviewed: 2026-12-18
---

An order to trade now at whatever price is available, taking liquidity from the book.

## In plain terms

:::plain[In plain terms]
A market order trades now, at whatever price is available. It does not name a price; it crosses the spread and takes the best orders resting on the other side. That makes it certain to fill, but not certain at what price, because a large order eats through several levels of the book and pays a worse average the deeper it goes.
:::

## A concrete example

A market buy for 700 shares against a book showing 500 at 99.99 and 1,200 at 99.98 fills 500 at 99.99 and 200 at 99.98, so the buyer pays a little more than the top of the book. That small gap between the price when the order was sent and the average it got is the [[slippage]], and for a large order it can be substantial. A trader wanting a known price uses a [[limit order]] instead and accepts the risk of not filling at all.

## Where you meet it

You meet market orders in every trading app, where a "buy now" button sends one, and on every exchange, where the [[matching engine]] takes it against the resting book. It is the natural order for a trader who cares more about trading than about price, and the wrong one for a large position, where it walks the book and moves the market against itself. The choice between speed and price is the whole difference between a market order and a limit order, a distinction at the heart of [[market microstructure]].

## Related terms

- [[limit order]]
- [[slippage]]
- [[liquidity]]
- [[spread]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
