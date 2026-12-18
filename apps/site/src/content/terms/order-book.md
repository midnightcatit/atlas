---
tier: working
domain: quant
related: [limit order book, price-time priority, matching engine, market microstructure]
last_reviewed: 2026-12-18
---

The set of resting buy and sell orders, maintained as feed messages arrive, which a strategy reads to see the market.

## In plain terms

:::plain[In plain terms]
An order book is the list of all buy and sell orders waiting to trade, grouped by price. It records how many shares or contracts are wanted at each price level on each side. A strategy reads it to see where buyers and sellers are waiting and how much they want, which is the closest thing markets have to a live picture of supply and demand.
:::

## A concrete example

A book for a stock might show bids of 100.00 for 500 shares and 99.99 for 1,200, and asks of 100.01 for 300 and 100.02 for 900. The spread between the best bid and best ask is one cent. A buyer sending a market order for 800 shares takes the 300 at 100.01 and 500 of the 900 at 100.02, leaving the best ask at 100.02 with 400 shares and the best bid unchanged.

## Where you meet it

You meet the order book at every exchange and broker: Nasdaq, the NYSE, CME, Binance. In code, a [[matching engine]] maintains it and a strategy reads it. Market data feeds such as [[ITCH]] publish the messages that build it, and a trading terminal draws it as the depth ladder a trader watches.

## Related terms

- [[limit order book]]
- [[price-time priority]]
- [[matching engine]]
- [[market microstructure]]

## Used in

- [The trading path](/low-latency/trading-path)
