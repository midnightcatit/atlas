---
tier: working
domain: quant
kind: protocol
related: [market data feed, order gateway, matching engine, limit order book]
last_reviewed: 2026-12-18
---

Nasdaq market data protocol: one compact binary message per book event, designed to be parsed at line rate.

## In plain terms

:::plain[In plain terms]
It is a market data protocol from Nasdaq: one compact binary message for each change to the order book, made to be parsed as fast as the line delivers bytes. Every add, cancel and execution is a small record with a [[sequence number]], and a receiver rebuilds the book by applying them in order. Nothing is padded or human-readable, because speed matters more than clarity on this wire.
:::

## A concrete example

An [[itch|ITCH]] message might be a few dozen bytes: a type byte, a sequence number, a stock symbol, a price in integer pennies, and a share count. A busy day brings millions of these a second, so the parser reads straight from a memory buffer with no allocation. If the sequence numbers show a gap, the receiver asks the exchange to resend the missing stretch and replays it, so its [[limit order book]] ends up matching the exchange's exactly.

## Where you meet it

You meet ITCH on the wire feeding the [[market data feed]] into a trading system, decoded by the [[feed handler]] and turned into an order book. It comes with a companion protocol for sending orders, and both are designed so a receiver can keep up at line rate on a single core. The format is the reason a feed handler can run in nanoseconds per message: fixed offsets, integer prices, and no parsing beyond reading fields at known positions.

## Related terms

- [[market data feed]]
- [[order gateway]]
- [[matching engine]]
- [[limit order book]]

## Used in

- [30 Matching engines and exchange protocols](/quant/matching-engines)
- [Build a matching engine](/build/matching-engine)
