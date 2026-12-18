---
tier: working
domain: quant
related: [maker, liquidity, market order, spread]
last_reviewed: 2026-12-18
---

A participant who crosses the spread with a marketable order and consumes liquidity.

## In plain terms

:::plain[In plain terms]
A taker is a trader who sends an order that trades at once against orders already resting in the book. By crossing the spread, the taker removes liquidity and pays the spread and any fee the exchange charges for taking. The opposite role is the maker, who posts an order and waits, adding liquidity. Most trades have one maker and one taker.
:::

## A concrete example

The best ask is 100.02 and a trader sends a buy market order. It trades at once against the resting sell, so that trader is the taker and pays 100.02, one cent above the mid of 100.015. The resting seller is the maker. On many exchanges the taker pays a fee, say 0.03 percent, while the maker earns a small rebate, which is why some strategies try to be the maker whenever they can.

## Where you meet it

You meet maker and taker in every exchange's fee schedule, in crypto exchanges where the maker-taker spread is explicit, and in the design of execution algorithms. A strategy's fee tier depends on how much volume it takes against how much it makes. Market makers aim to be the maker on most trades and take only when they must. This rule belongs to [[market microstructure]], the study of how the order book behaves.

## Related terms

- [[maker]]
- [[liquidity]]
- [[market order]]
- [[spread]]

## Used in

- [Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
