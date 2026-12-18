---
tier: working
domain: quant
kind: metric
related: [random variable, variance, law of large numbers, martingale]
last_reviewed: 2026-12-18
---

The probability-weighted average of a [[random variable]]: the number a long run of draws settles toward.

## In plain terms

:::plain[In plain terms]
The [[expected value]] is the average you would get over the long run, with each outcome counted in proportion to how likely it is. You multiply each possible result by its probability and add them up. It is not the most likely single result; it is the centre the average of many draws moves toward, which can be quite different from any one draw.
:::

## A concrete example

A fair six-sided die has an expected value of 3.5, the sum of one through six divided by six, even though you can never roll a 3.5. A bet that pays ten with probability one in ten and nothing otherwise has an expected value of one. A coin game where heads wins two and tails loses one has an expected value of half a unit per play, so it is worth playing many times if you can afford the swings.

## Where you meet it

You meet expected value whenever a decision is made under uncertainty: the price of insurance, the value of an option, the sizing of a bet. A trading strategy with a positive expected value per trade can still lose for a while, because the average only shows itself over many trades and the [[variance]] around it can be large. It is the first number a quant computes about a gamble, and often the only one that matters over a long enough run.

## Related terms

- [[random variable]]
- [[variance]]
- [[law of large numbers]]
- [[martingale]]

## Used in

- [27 Probability and stochastic processes](/quant/probability-and-stochastic-processes)
