---
tier: working
domain: quant
kind: concept
related: [fifo, queue position, limit order book, matching engine]
last_reviewed: 2026-12-18
---

The rule that better prices fill first and, at the same price, earlier orders fill first.

## In plain terms

:::plain[In plain terms]
[[Price-time priority]] is the ordering rule most exchanges use to decide whose order fills first. An order offering a better price wins over one offering a worse price. Among orders at the same price, the one that arrived first wins. That second part is why getting to a price level early matters: at the same price, the queue order is the only thing that decides who trades.
:::

## A concrete example

Three buy orders rest at 100.00: 200 shares placed at 09:00:00.100, 500 at 09:00:00.050 and 300 at 09:00:00.200. A sell order arrives for 400 shares. Under price-time priority the 500-share order, placed earliest, fills first and takes all 400. Had the sell been for 600 shares, the earliest order would take 500 and the next earliest would take the remaining 100, while the latest order gets nothing.

## Where you meet it

You meet price-time priority in the rulebooks of most stock and crypto exchanges and in the [[matching engine]] that enforces it. Nasdaq, the NYSE and Binance all fill this way for the main book. A trading strategy's whole design depends on it, because being early at a price is worth more than being large there, the opposite of a [[pro-rata]] market. This rule belongs to [[market microstructure]], the study of how the order book behaves.

## Related terms

- [[fifo]]
- [[queue position]]
- [[limit order book]]
- [[matching engine]]

## Used in

- [Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
