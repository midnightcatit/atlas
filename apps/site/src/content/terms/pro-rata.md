---
tier: working
domain: quant
kind: mechanism
related: [price-time priority, matching engine, limit order book, queue position]
last_reviewed: 2026-12-18
---

A matching rule that splits a fill at a price across resting orders in proportion to their size, instead of by arrival.

## In plain terms

:::plain[In plain terms]
[[Pro-rata]] is a matching rule used in some futures and options markets. When an incoming order hits a price level, it does not fill the oldest order first. Instead it fills every resting order at that level in proportion to its size, so a large order gets a larger share than a small one. This rewards size rather than speed.
:::

## A concrete example

Two resting orders sit at the same price: 300 contracts from one trader and 100 from another. An incoming order for 200 contracts fills pro-rata, so the 300-order gets 75 percent of the fill, 150 contracts, and the 100-order gets 25 percent, 50 contracts. Under [[price-time priority]] whichever of the two was earlier would have taken all 200. Some markets use pro-rata with a small priority for the first order at the level.

## Where you meet it

You meet pro-rata in exchange rules, especially in interest-rate and agricultural futures, and in the matching engines that run them. A trader's execution changes completely with the rule: under pro-rata you want to be large at a price level, and under price-time you want to be early. The CME publishes both allocation methods and which products use each.

## Related terms

- [[price-time priority]]
- [[matching engine]]
- [[limit order book]]
- [[queue position]]

## Used in

- [Matching engines and exchange protocols](/quant/matching-engines)
- [Build a matching engine](/build/matching-engine)
