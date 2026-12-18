---
tier: working
domain: quant
related: [limit order book, price-time priority, market order, sequencer]
last_reviewed: 2026-12-18
---

The exchange component that applies incoming orders one at a time against the book and produces the resulting trades.

## In plain terms

:::plain[In plain terms]
The [[matching engine]] is the part of an exchange that takes incoming orders, applies them one at a time against the book, and produces the trades that result. It keeps the book, pairs a buy with a sell when their prices cross, and decides who fills first. One strict order is the point: every participant sees the same sequence, so they all agree on what traded and when.
:::

## A concrete example

Orders arrive on a single [[sequencer]] thread and are applied in the order they were given a place, so a buy at 100.01 immediately matches the best resting ask. When two orders would fill at the same price, the earlier one goes first, the rule called price then time priority. The engine emits a fill to each side and updates the book, then moves to the next order. A well-built one handles millions of orders a second and answers in microseconds, while staying single-threaded so the order is never in doubt.

## Where you meet it

You meet the matching engine at the centre of every exchange, and behind the ladder of prices a trading app shows. Crypto exchanges, stock exchanges and dark pools all have one, and its rules decide the outcome of every trade in the book. It takes orders from an [[order gateway]] and publishes trades on the [[market data feed]], and its speed and correctness are the reason an exchange measures its latency in microseconds.

## Related terms

- [[limit order book]]
- [[price-time priority]]
- [[market order]]
- [[sequencer]]

## Used in

- [30 Matching engines and exchange protocols](/quant/matching-engines)
- [Build a matching engine](/build/matching-engine)
