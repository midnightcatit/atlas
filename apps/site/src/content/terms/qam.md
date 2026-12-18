---
tier: working
domain: radio and signals
kind: mechanism
platform: QAM
related: [modulation, constellation, signal-to-noise ratio, ofdm]
last_reviewed: 2026-12-18
---

Quadrature amplitude modulation: a scheme that uses both amplitude and phase, so symbols sit on a grid in a plane.

## In plain terms

:::plain[In plain terms]
[[qam|QAM]] sends bits by changing both the strength, called amplitude, and the timing, called phase, of a [[carrier wave|carrier wave]] at the same time. Each combination of amplitude and phase is one symbol, and a symbol carries several bits. The possible symbols form a grid, and the more points the grid has, the more bits each symbol carries.
:::

## A concrete example

16-QAM places 16 symbols on a 4 by 4 grid, so each symbol carries 4 bits. 256-QAM has 256 points and carries 8 bits per symbol. A Wi-Fi link using 256-QAM at about 11 million symbols a second moves roughly 88 megabits a second in one stream. The cost is that the points sit closer together, so noise is more likely to push a symbol onto a neighbour, which is why higher QAM needs a cleaner signal.

## Where you meet it

You meet QAM in Wi-Fi, where the radio picks a modulation and coding scheme, in cable modems, in 4G and 5G, and in DSL. A router's status page shows the order it negotiated, and a phone drops the QAM order as you move away from the tower, trading speed for reliability.

## Related terms

- [[modulation]]
- [[constellation]]
- [[signal-to-noise ratio]]
- [[ofdm]]

## Used in

- [Radio and signals](/physical/radio-and-signals)
- [WiFi and 802.11](/physical/wifi)
