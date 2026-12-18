---
tier: working
domain: radio and signals
kind: metric
related: [decibel, amplitude, signal-to-noise ratio, link budget]
last_reviewed: 2026-12-18
---

How much a stage multiplies a signal, usually in decibels.

## In plain terms

:::plain[In plain terms]
Gain is how much a stage multiplies a signal. An amplifier with a gain of 20 decibels makes the power a hundred times larger. A loss is the same idea with a negative number: an attenuator or a length of cable that halves the power has a gain of about minus 3 decibels. Using decibels means the stages of a chain can be added up instead of multiplied.
:::

## A concrete example

An [[antenna]] might have a gain of 6 decibels, meaning it focuses power in a direction rather than radiating equally. Two amplifiers in a row, each 10 decibels, give 20 decibels of gain between them, a factor of a hundred, because 10 plus 10 is 20 on this scale. A cable that loses 3 decibels halves the power on the way out. The whole chain is worked out by walking along and adding the gains and the losses.

## Where you meet it

You meet gain on every radio chain: the antenna, the amplifiers, the filters, and the cable between them each carry a gain or a loss in decibels. A receiver's sensitivity is set by how much gain it can apply before the noise it adds swamps the signal, which is why good amplifiers are placed early. Summing the gains and losses along a link against the power available is the [[link budget]], and it decides whether a connection closes.

## Related terms

- [[decibel]]
- [[amplitude]]
- [[signal-to-noise ratio]]
- [[link budget]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
