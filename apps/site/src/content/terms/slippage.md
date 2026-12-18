---
tier: working
domain: quant
kind: metric
related: [market impact, price impact, effective spread, vwap]
last_reviewed: 2026-12-18
---

The gap between the price you expected and the price you actually got, often from walking the book.

## In plain terms

:::plain[In plain terms]
Slippage is the difference between the price you expected when you decided to trade and the average price you actually paid. It comes from the market moving while your order is in flight, or from the order being large enough to take several levels of the book at worse prices. Slippage is a cost, measured in price or in basis points, and it grows with order size and with how fast the market is moving.
:::

## A concrete example

You see the best ask at 100.02 and send a buy order for 1,000 shares, expecting to pay about that. By the time it lands the price has ticked up, and the order takes 100.02, 100.03 and 100.04, filling at an average of 100.028. The slippage is 0.8 cents a share, or 8 basis points, about 8 dollars on the order. A patient order that posts and waits might reduce it, but risks not filling at all.

## Where you meet it

You meet slippage in every trading desk's execution reports, in backtests where ignoring it flatters the strategy, and in tools that compare arrival price to fill price. Brokers report it as implementation shortfall, and large orders use algorithms such as [[vwap|VWAP]] or [[twap|TWAP]] to spread the trade and cut the impact. This rule belongs to [[market microstructure]], the study of how the order book behaves.

## Related terms

- [[market impact]]
- [[price impact]]
- [[effective spread]]
- [[vwap]]

## Used in

- [Market microstructure and order books](/quant/market-microstructure)
- [Backtesting, execution, and risk systems](/quant/backtesting-and-execution)
