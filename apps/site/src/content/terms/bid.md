---
tier: working
domain: quant
kind: concept
related: [ask, limit order, limit order book, spread]
last_reviewed: 2026-12-18
---

A resting order to buy at or below a stated price. The best bid is the highest one.

## In plain terms

:::plain[In plain terms]
A bid is an offer to buy that waits in the market until someone sells to it or it is cancelled. It names a price and a quantity, and it only trades at that price or lower. The best bid is the highest price anyone is willing to pay right now, and it sits on one side of the order book, facing the asks on the other.
:::

## A concrete example

A stock's book shows bids at 99.99 for 500 shares, 99.98 for 1,200, and 99.97 for 3,000. The best bid is 99.99. If a market sell order for 700 shares arrives, it takes the 500 at 99.99 and the remaining 200 at 99.98, so the seller gets a slightly worse average price than the top of the book. The best ask might be 100.01, which makes the [[spread]] two cents wide at the touch.

## Where you meet it

You meet bids in every exchange and in the trading apps people use, where the screen shows the best bid and ask side by side. The bid is one half of the [[limit order book]], the running list of resting buy and sell orders that a [[matching engine]] pairs up, and the study of it all is [[market microstructure]]. A market maker makes a living by posting both a bid and an ask and earning the spread, and a taker pays it to trade immediately.

## Related terms

- [[ask]]
- [[limit order]]
- [[limit order book]]
- [[spread]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
