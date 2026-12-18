---
tier: working
domain: quant
related: [taker, limit order, spread, liquidity]
last_reviewed: 2026-12-18
---

A participant who posts a resting limit order and provides liquidity.

## In plain terms

:::plain[In plain terms]
A maker is a trader who posts a resting order and waits, adding an order to the book rather than taking one off it. The maker names a price and stands ready to trade; the taker crosses the spread to trade right away against that order. Because makers supply the resting orders everyone else trades against, exchanges often pay them a small rebate and charge the taker a fee.
:::

## A concrete example

A market maker quotes a bid at 99.99 and an ask at 100.01, a two-cent spread. If a seller hits the bid and a buyer lifts the ask, the maker buys at 99.99 and sells at 100.01, earning two cents a share on the round trip. The risk is that the price moves while an order rests: the maker gets filled exactly when the market is about to run against them, a cost called [[adverse selection]] that eats into the spread.

## Where you meet it

You meet makers in every exchange, and market making is a business of quoting both sides of the book many times a second and managing the inventory that results. The maker-versus-taker split is built into exchange fees, which is why a firm cares whether its orders rest or cross. The whole arrangement lives in the [[limit order book]], where resting makers supply the orders that takers, and [[market order|market orders]], consume. The study of how they all interact is [[market microstructure]].

## Related terms

- [[taker]]
- [[limit order]]
- [[spread]]
- [[liquidity]]

## Used in

- [29 Market microstructure and order books](/quant/market-microstructure)
- [Build a matching engine](/build/matching-engine)
