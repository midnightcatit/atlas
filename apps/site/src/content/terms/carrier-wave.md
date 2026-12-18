---
tier: working
domain: radio and signals
kind: concept
related: [modulation, amplitude, frequency, phase]
last_reviewed: 2026-12-18
---

A single pure tone that a transmitter wiggles to carry data. The wiggle, not the tone, holds the bits.

## In plain terms

:::plain[In plain terms]
A transmitter starts with one steady tone and changes it to spell out data, in its height, in its timing, or in both. The steady tone carries nothing by itself; the changes do. The receiver knows the tone in advance and watches for the changes, which is far easier than trying to sense the raw wave from nothing. This is why every radio has a carrier.
:::

## A concrete example

An AM radio station broadcasts a steady carrier near 1 megahertz and wiggles its amplitude with the audio, which runs up to about 5 kilohertz. Wi-Fi works at 2.4 gigahertz and rides its data on the phase and amplitude of the carrier together, a scheme called quadrature amplitude modulation, so each change of the wave encodes several bits rather than one. The carrier is the blank page; the modulation is the ink on it.

## Where you meet it

You meet the [[carrier wave]] in every radio you own: broadcast AM and FM, Wi-Fi, Bluetooth, and cellular. Each defines a carrier frequency, then a [[modulation]] scheme to put bits on it, whether by changing [[amplitude]], [[frequency]], or [[phase]]. A receiver's first job is to lock onto the carrier at all, since without that lock it cannot tell a change in the signal from its own drift.

## Related terms

- [[modulation]]
- [[amplitude]]
- [[frequency]]
- [[phase]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
