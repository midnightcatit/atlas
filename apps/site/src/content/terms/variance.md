---
tier: working
domain: quant
kind: metric
related: [standard deviation, expected value, random variable, distribution]
last_reviewed: 2026-12-18
---

How far the draws of a [[random variable]] spread around their mean, on average, squared.

## In plain terms

:::plain[In plain terms]
Variance measures how spread out the values of something are. It is the average of the squared distance of each value from the mean. Squaring makes every difference positive, so values above and below the mean both count, but it also puts variance in squared units. That is why its square root, the [[standard deviation]], is often easier to read. A large variance means the values scatter widely.
:::

## A concrete example

Two investments each average a 5 percent annual return. One returns 4.9 percent every year; the other swings between minus 10 and plus 20. The first has a variance near zero and the second a large one. In dollar terms the second can wipe out a year of gains in a single bad year, which the average return alone hides. Portfolio theory uses variance, and the covariance between assets, to trade return against risk.

## Where you meet it

You meet variance in statistics and every risk model, in the sharpness of a measurement, and in code through numpy.var. In machine learning the bias-variance tradeoff describes whether a model is too simple or too flexible, and in finance variance and covariance drive portfolio construction.

## Related terms

- [[standard deviation]]
- [[expected value]]
- [[random variable]]
- [[distribution]]

## Used in

- [Probability and stochastic processes](/quant/probability-and-stochastic-processes)
