---
tier: working
domain: radio and signals
kind: metric
related: [amplitude, gain, signal-to-noise ratio, dbm]
last_reviewed: 2026-12-18
---

A logarithmic scale for power ratios. An increase of 3 dB is about double the power, and 10 dB is ten times.

## In plain terms

:::plain[In plain terms]
A decibel compares two powers on a log scale, because they range over enormous factors that plain numbers handle badly. Doubling the power adds about 3 dB, and ten times the power adds 10 dB. The point of a log scale is that it turns multiplication into addition: a chain of stages is worked out by adding each one's decibels rather than multiplying the raw ratios.
:::

## A concrete example

Three decibels is a factor of two in power, ten decibels is ten, and twenty decibels is a hundred. A signal that arrives a hundred times weaker than it left is down 20 dB. Power is often quoted against a fixed reference: [[dBm]] means decibels relative to one milliwatt, so 0 dBm is 1 milliwatt, 30 dBm is 1 watt, and a Wi-Fi [[access point]] at 20 dBm radiates 100 milliwatts. A phone's received signal can be 70 dB below the transmitter and still work.

## Where you meet it

You meet decibels on the volume slider of every audio device, in the signal bars of a phone, and in the specification of an [[antenna]]'s [[gain]] or a length of fibre. A loss is a negative number of decibels and a gain is positive, and because they add, a network engineer can sum the losses along a link and check they are smaller than the power available, which is the [[link budget]]. It is the same arithmetic behind [[dbm]] readings and signal-to-noise ratios.

## Related terms

- [[amplitude]]
- [[gain]]
- [[signal-to-noise ratio]]
- [[dbm]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
