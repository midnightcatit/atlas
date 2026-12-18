---
tier: working
domain: radio and signals
kind: mechanism
related: [amplitude, frequency, phase, qam]
last_reviewed: 2026-12-18
---

Changing a [[carrier wave]] in a pattern that carries information, by moving its amplitude, its frequency, or its phase.

## In plain terms

:::plain[In plain terms]
Modulation changes a carrier wave in a pattern that carries information. The transmitter can move the wave's height, its timing, or its angle, and the receiver reads which changes were made and turns them back into bits. The steady tone carries nothing by itself; the pattern of changes is the message, and the scheme is the set of changes the two sides agreed to use.
:::

## A concrete example

AM radio moves the amplitude of the carrier with the audio, so the height of the wave follows the sound. FM moves the frequency instead, which resists noise better. Wi-Fi moves the phase and the amplitude together, packing several bits into each change; that is a [[qam|QAM]] scheme, and its density, from four points up to a thousand, sets how many bits a single change carries, in exchange for needing a cleaner signal to keep the points apart.

## Where you meet it

You meet modulation in every radio: the AM and FM in the name of the band, the QAM in a Wi-Fi or cable modem setting, the phase-shift keying in a satellite link. A modem's spec sheet often names a long list, from a robust low-rate scheme up to a dense one, and the modem picks among them as the signal allows. It sits on top of the carrier and below any error correction, the layer that decides how bits become changes in a wave.

## Related terms

- [[amplitude]]
- [[frequency]]
- [[phase]]
- [[qam]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
