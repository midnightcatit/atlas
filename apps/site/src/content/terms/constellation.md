---
tier: working
domain: radio and signals
kind: structure
related: [qam, phase, amplitude, signal-to-noise ratio]
last_reviewed: 2026-12-18
---

The set of allowed symbol states drawn as points in the amplitude and phase plane. Closer points mean less noise margin.

## In plain terms

:::plain[In plain terms]
A digital symbol can be drawn as a point in a plane: its distance from the middle is its height, and its angle is its timing within the wave. The set of allowed points is the scheme's alphabet, and a transmitter sends data by moving from one point to another. How far apart the points sit decides how much noise the receiver can tolerate before it mistakes one for its neighbour.
:::

## A concrete example

A [[qam|16-QAM]] scheme has sixteen points in a four-by-four grid, so each point carries four bits. The points are closer together than the four points of QPSK, where each carries two bits, so 16-QAM sends twice the data in the same band but needs a stronger signal to keep the points apart. That is why a good link falls back to a simpler scheme: fewer bits per symbol, but a wider margin against noise.

## Where you meet it

You meet the constellation in every modern radio that changes its data rate with conditions: Wi-Fi, cable modems, DSL and 5G all pick a denser or sparser scheme as the signal allows. The receiver reads which point it landed on, and the graph of all the points is the picture engineers study to judge a link. It ties together [[amplitude]], [[phase]], and the [[signal-to-noise ratio]] the link can hold.

## Related terms

- [[qam]]
- [[phase]]
- [[amplitude]]
- [[signal-to-noise ratio]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
