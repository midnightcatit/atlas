---
tier: working
domain: quant
kind: concept
related: [brownian motion, geometric brownian motion, random walk, martingale]
last_reviewed: 2026-12-18
---

The average growth rate of a process, the part that is not random.

## In plain terms

:::plain[In plain terms]
Drift is the steady push in a process that also has a random part. Over time the randomness spreads the possible outcomes wider, but the drift sets the direction and the average pace at which the middle moves. A process can have a strong drift and still wander a long way from it, especially over a short window, because the noise can outweigh the push for a while.
:::

## A concrete example

A stock is modelled as growing about 8 percent a year on average with a [[volatility]] of 20 percent. After one year the drift has moved the expected price up by roughly 8 percent, but the volatility means the range of likely prices spans a wide band around it: about two thirds of the time the outcome lands within plus or minus 20 percent of that average. After a single day, the drift is almost invisible; after a decade, it dominates the noise.

## Where you meet it

You meet drift in every model of prices and rates, most visibly in [[geometric Brownian motion]], where it is the growth term and the volatility is the spread term. A trading signal tries to estimate it from history, and an option price depends on it, because the average future matters to the payout. It is the counterpart to the random part: one sets the direction, the other the uncertainty around it.

## Related terms

- [[brownian motion]]
- [[geometric brownian motion]]
- [[random walk]]
- [[martingale]]

## Used in

- [27 Probability and stochastic processes](/quant/probability-and-stochastic-processes)
