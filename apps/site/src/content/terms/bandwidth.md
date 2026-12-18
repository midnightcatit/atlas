---
tier: working
domain: radio and signals
kind: metric
related: [frequency, modulation, decibel, carrier wave]
last_reviewed: 2026-12-18
---

The range of frequencies a signal occupies, and therefore how much data it can carry.

## In plain terms

:::plain[In plain terms]
Bandwidth is the width of the slice of the spectrum a signal uses, measured in hertz. A wider slice lets the wave change state more often per second, so more symbols, and so more data, fit into the same time. It is a width, not a speed: the wave itself travels at a fixed speed, and bandwidth is how much of the band you have claimed to send information through.
:::

## A concrete example

A single Wi-Fi channel is 20 MHz wide and carries on the order of 100 megabits per second. Bond four channels into an 80 MHz block and the rate climbs toward 400 megabits, because the wider band packs in more data per symbol time. On the other end, an old dial-up modem had only about 3.4 kHz of a phone line and reached 56 kilobits per second, roughly a thousand times narrower and about a thousand times slower.

## Where you meet it

You meet bandwidth in radio channel plans, where regulators hand out blocks of spectrum, and in the specification of every wireless standard. A 5G carrier can be 100 MHz wide; a fibre can carry thousands of gigahertz. The word is also used loosely for network speed, where "more bandwidth" means more bits per second, but in the physical layer it always means the frequency range, tied to [[frequency]] and to how densely a [[modulation]] scheme can pack bits.

## Related terms

- [[frequency]]
- [[modulation]]
- [[decibel]]
- [[carrier wave]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
