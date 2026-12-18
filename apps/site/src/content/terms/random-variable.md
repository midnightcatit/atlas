---
tier: working
domain: quant
kind: concept
related: [distribution, expected value, variance, monte carlo]
last_reviewed: 2026-12-18
---

A number whose value depends on an outcome you cannot predict, such as the payoff of a coin toss or the return of tomorrow.

## In plain terms

:::plain[In plain terms]
A [[random variable]] is a rule that assigns a number to each possible outcome of something uncertain. Toss a coin and let heads be 1 and tails be 0: that number is a random variable. Tomorrow's stock return is one too, taking many possible values with different chances. Naming the variable lets you reason about its average, its spread and the chance of extreme values.
:::

## A concrete example

A fair coin turned into a payoff of 1 for heads and 0 for tails is a random variable with two values, each with probability 0.5. Its [[expected value]] is 0.5 and its variance is 0.25. A daily stock return modeled as a normal random variable with mean 0 and [[standard deviation]] 1.5 percent has a different shape: many values, most near zero, with the extremes getting ever less likely.

## Where you meet it

You meet random variables throughout probability and quantitative finance: the payoff of an option, the number of requests arriving per second, the error in a measurement, the loss on a portfolio. Code names them directly as a distribution object in NumPy, SciPy or PyTorch, and a [[Monte Carlo]] simulation is just drawing many values of one.

## Related terms

- [[distribution]]
- [[expected value]]
- [[variance]]
- [[monte carlo]]

## Used in

- [Probability and stochastic processes](/quant/probability-and-stochastic-processes)
