---
tier: working
domain: quant
kind: concept
related: [market data feed, feed handler, limit order book, itch]
last_reviewed: 2026-12-18
---

The stream of quotes and trades an exchange publishes, which a [[feed handler]] decodes into an order book.

## In plain terms

:::plain[In plain terms]
Market data is the stream an exchange publishes: the quotes resting in the book and the trades that just happened. Feeding it into a trading system is what gives that system a live view of who wants to buy and sell, and at what price. It is the raw material of trading, and its timeliness is often the difference between a good price and a missed one.
:::

## A concrete example

A busy exchange publishes millions of messages a second, each a small change: an order added, cancelled, or executed. A trading firm subscribes, decodes the messages, and rebuilds the [[limit order book]] change by change, so it sees the market nearly as the exchange does. The value is in the freshness: a firm that learns about a new best price a microsecond before its rival can trade against it first, and at scale that microsecond is worth real money.

## Where you meet it

You meet market data in every exchange, from the public stream a retail broker shows its customers to the low-latency feed a trading firm pays for. The exchange publishes it in a compact protocol, and the subscriber decodes it in a [[feed handler]]. The whole arrangement exists so participants can see the market as it changes, and the closer to the source and the faster the decode, the smaller the gap between the market and the picture a firm trades from. The study of how it all fits together is [[market microstructure]].

## Related terms

- [[market data feed]]
- [[feed handler]]
- [[limit order book]]
- [[itch]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
- [30 Matching engines and exchange protocols](/quant/matching-engines)
