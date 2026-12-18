---
tier: working
domain: quant
related: [market data feed, limit order book, matching engine, itch]
last_reviewed: 2026-12-18
---

The process that receives a [[market data feed]], decodes the wire format, arbitrates duplicate lines, and maintains the order book.

## In plain terms

:::plain[In plain terms]
The [[feed handler]] is the front door of a trading system. It receives the exchange's market data, decodes the compact wire format, sorts out lines that arrive out of order or twice, and keeps the order book up to date. Everything downstream depends on it being correct and fast, because it is the first thing to see the market change.
:::

## A concrete example

A handler subscribes to a Nasdaq [[itch]] feed sent over multicast and decodes its binary messages: an add, a cancel, an execute, each a few bytes. On a busy day that is millions of messages a second, so the handler keeps its book in memory and avoids allocating. If it detects a gap in the sequence numbers it asks the exchange to resend the missing stretch, then replays it so the book matches the exchange exactly.

## Where you meet it

You meet the feed handler on every trading desk and inside every exchange-connected system, written to run on a dedicated core with a network card that hands it packets directly. It feeds the [[limit order book]] and, downstream, the strategies that decide to trade. Speed matters because the market has already moved by the time a slow handler catches up, and a missed or misordered message means the book it holds no longer matches the exchange.

## Related terms

- [[market data feed]]
- [[limit order book]]
- [[matching engine]]
- [[itch]]

## Used in

- [26 The trading path](/low-latency/trading-path)
