---
tier: working
domain: quant
kind: mechanism
related: [look-ahead bias, survivorship bias, overfitting, walk-forward]
last_reviewed: 2026-12-18
---

Replaying history to pretend you traded a signal, so you can see how it would have done before risking real money.

## In plain terms

:::plain[In plain terms]
A [[backtest]] feeds a trading rule through past prices, in the same order the market saw them, and records the trades it would have made. It is a rehearsal with no real money at risk. Done honestly it shows whether a rule has anything to it; done carelessly it flatters the rule, because it is easy to peek at the future without meaning to.
:::

## A concrete example

A simple rule buys when a 10-day average crosses above a 30-day average and sells on the reverse, run over ten years of daily prices, about 2,520 trading days. The raw result might show a large gain, but subtract a realistic cost of one basis point per trade and the edge shrinks. Check the same rule on a period it has never seen and it often weakens, which is the honest test, and the reason a [[walk-forward]] run is trusted more than one long fit.

## Where you meet it

You meet backtesting in every quant desk and in tools like QuantConnect, Backtrader and Zipline. A backtest shares machinery with a live system: it replays a recorded [[market data feed]] through the same signal and order logic. The pitfalls have names, [[look-ahead bias]], [[survivorship bias]] and [[overfitting]], and avoiding them is most of the work of making a backtest mean anything.

## Related terms

- [[look-ahead bias]]
- [[survivorship bias]]
- [[overfitting]]
- [[walk-forward]]

## Used in

- [31 Backtesting, execution, and risk systems](/quant/backtesting-and-execution)
