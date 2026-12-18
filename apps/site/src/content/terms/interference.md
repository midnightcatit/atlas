---
tier: working
domain: radio and signals
kind: concept
related: [signal-to-noise ratio, co-channel interference, spread spectrum, crosstalk]
last_reviewed: 2026-12-18
---

Other signals in the same band that mix with the wanted one and make it harder to read.

## In plain terms

:::plain[In plain terms]
Interference is other signals in the same band mixing with the one you want. It comes from nearby transmitters on the same or a neighbouring channel, from reflections of your own signal, and from everyday devices. The receiver sees your signal plus everything else, and the ratio of the two decides whether it can still tell the bits apart. A stronger wanted signal or a cleaner, wider channel pushes that ratio up.
:::

## A concrete example

Two Wi-Fi access points on the same channel share the air and take turns, so both slow down even though neither is broken. A microwave oven leaking near 2.4 gigahertz adds a burst of broadband noise that a nearby laptop hears as a freeze. Adding an [[access point]] can make things worse rather than better if it lands on the same channel, which is why channel planning treats the band as a scarce shared resource and spreads the towers out.

## Where you meet it

You meet interference in every wireless network: the Wi-Fi channel a router picks, the cell a phone is on, and the reason a signal drops in a crowded place. Engineers talk about it as a ratio, the wanted signal against the noise and the interference together, the [[signal-to-noise ratio]], and a link works while that ratio stays high enough. Techniques like [[spread spectrum]] and frequency hopping exist largely to make a link more resistant to interference from others.

## Related terms

- [[signal-to-noise ratio]]
- [[co-channel interference]]
- [[spread spectrum]]
- [[crosstalk]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
