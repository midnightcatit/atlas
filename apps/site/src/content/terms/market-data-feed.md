---
tier: working
domain: quant
kind: concept
related: [market data, feed handler, limit order book, itch]
last_reviewed: 2026-12-18
---

The stream of book changes and trades an exchange publishes to participants.

## In plain terms

:::plain[In plain terms]
The stream of book changes and trades an exchange publishes to its participants, so they can keep a live view of the market. It is a one-way broadcast: the exchange sends, the subscribers listen and rebuild the order book themselves. Nothing is sent back on this stream; a firm's own orders travel on a separate, private channel.
:::

## A concrete example

A [[market data feed]] might be a multicast stream of compact binary messages, one per change to the book, each carrying a [[sequence number]]. A subscriber decodes them straight into memory and watches the numbers, because a gap means a message was lost and the book is now wrong; it then asks the exchange to resend the missing stretch and replays it. A busy feed carries millions of messages a second, and keeping up is the whole job of the receiver.

## Where you meet it

You meet the feed at the edge of every exchange-connected system, as a multicast group a firm subscribes to and decodes in its [[feed handler]]. The public version is what a broker shows retail traders with a delay; the direct version is what a trading desk pays for to act first. It is the same book either way, published as a stream of small changes, and the closer a firm reads it to the moment of the change, the better its picture of the market. The study of the book it rebuilds is [[market microstructure]].

## Related terms

- [[market data]]
- [[feed handler]]
- [[limit order book]]
- [[itch]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
- [30 Matching engines and exchange protocols](/quant/matching-engines)
