---
tier: working
domain: quant
kind: metric
related: [variance, volatility, distribution, expected value]
last_reviewed: 2026-12-18
---

The square root of the variance, in the same units as the data.

## In plain terms

:::plain[In plain terms]
[[Standard deviation]] measures how far the values of a set typically sit from their average. It is the square root of the variance, which brings it back into the same units as the data: if returns are in percent, the standard deviation is in percent too. A small number means the values cluster near the mean; a large one means they are spread out. In finance it is the common measure of [[volatility]].
:::

## A concrete example

A stock whose daily returns have a standard deviation of 1.5 percent moves about 1.5 percent up or down on a typical day, and roughly two days in three fall within 1.5 percent of the average. Its annualized volatility is about 1.5 times the square root of 252 trading days, near 24 percent. Doubling the position doubles the dollar risk but leaves the percentage spread the same.

## Where you meet it

You meet standard deviation in every statistics textbook, in risk reports where it is called volatility, in quality control, where six sigma is about standard deviations, and in code through numpy.std or the equivalent in any language. The [[sharpe ratio|Sharpe ratio]] is built from it, and so is much of portfolio risk management.

## Related terms

- [[variance]]
- [[volatility]]
- [[distribution]]
- [[expected value]]

## Used in

- [Probability and stochastic processes](/quant/probability-and-stochastic-processes)
