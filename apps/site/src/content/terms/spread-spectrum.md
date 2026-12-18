---
tier: working
domain: radio and signals
kind: mechanism
related: [dsss, ofdm, interference, spectrum]
last_reviewed: 2026-12-18
---

Spreading a signal over a much wider band than its data needs, so narrow interference can be averaged away and the link is harder to jam.

## In plain terms

:::plain[In plain terms]
[[spread spectrum|Spread spectrum]] takes a signal that needs only a narrow band and spreads it across a much wider one. The data is still there, but each bit is spread using a code, and the receiver uses the same code to gather it back. Because the signal is spread thin, a narrow interferer damages only a small part of it, and because the code is needed to recover it, the link is harder to detect or jam.
:::

## A concrete example

Bluetooth's data needs about 1 MHz, but it hops among 79 channels in the 2.4 GHz band 1,600 times a second, a form of spread spectrum. If one channel is busy, the loss is brief because the next hop is elsewhere. [[GPS]] spreads its signal across more than 20 MHz while sending only about 50 bits a second, which is why a tiny signal from a satellite can still be recovered through noise and jamming.

## Where you meet it

You meet spread spectrum in Bluetooth and Wi-Fi, in GPS, in 3G CDMA, and in military radios. Its two main forms are direct-sequence, which multiplies the signal by a fast code, and frequency-hopping, which jumps between frequencies. A phone, a pair of earbuds and a satellite receiver all rely on it.

## Related terms

- [[dsss]]
- [[ofdm]]
- [[interference]]
- [[spectrum]]

## Used in

- [Radio and signals](/physical/radio-and-signals)
- [GPS, satellite, and positioning](/physical/positioning-and-satellite)
