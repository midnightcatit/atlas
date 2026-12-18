---
tier: working
domain: quant
related: [bid, ask, limit order, matching engine]
last_reviewed: 2026-12-18
---

Two sorted lists of resting orders, buys and sells, with a rule for who fills first when they meet.

## In plain terms

:::plain[In plain terms]
The [[limit order book]] is two sorted lists of resting orders, the buys and the sells, with a rule for who fills first when they meet. The highest buy and the lowest sell face each other across the spread, and a new order that crosses takes the best available price on the other side. It is the running record of everyone who is willing to trade and at what price.
:::

## A concrete example

The best bid might be 99.99 and the best ask 100.01, a spread of two cents. A market buy for 700 shares takes 500 at 99.99 and 200 at 99.98, the next level down, so the buyer gets a slightly worse average than the top of the book. When two orders share a price, the one that arrived first fills first, a rule called price then time priority, and it is why being fast to a price matters to a market maker.

## Where you meet it

You meet the order book in every exchange, on the screen of a trading app as the ladder of bids and asks, and in the [[feed handler]] of a trading system that rebuilds it from a [[market data feed]] message by message. A [[matching engine]] keeps the book and pairs incoming orders, and its rules, price first and then arrival time, decide the outcome of every trade. The book is the market's memory of who wants what, and the study of it is [[market microstructure]].

## Related terms

- [[bid]]
- [[ask]]
- [[limit order]]
- [[matching engine]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
