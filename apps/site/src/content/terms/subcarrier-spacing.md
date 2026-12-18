---
tier: working
domain: wireless
kind: metric
related: [ofdm, subcarrier, frequency, bandwidth]
last_reviewed: 2026-12-18
---

The frequency gap between [[OFDM]] subcarriers, from 15 kHz up to 240 kHz in 5G.

## In plain terms

:::plain[In plain terms]
OFDM splits a wide channel into many narrow subcarriers sitting side by side. The [[subcarrier spacing]] is the frequency gap between one and the next. A wider gap makes each symbol shorter in time, which handles fast movement and echoes better, but it also needs more bandwidth for the same amount of data. 5G lets the spacing change to fit the situation.
:::

## A concrete example

4G LTE uses a fixed subcarrier spacing of 15 kHz. 5G NR can use 15, 30, 60, 120 or 240 kHz. At 15 kHz a symbol lasts about 66.7 microseconds; at 60 kHz it lasts about 16.7 microseconds, four times shorter. A car on a highway uses the wider spacing because the shorter symbols cope with the Doppler shift; a fixed indoor cell can use 15 kHz for efficiency.

## Where you meet it

You meet subcarrier spacing in the 5G NR specification, in the [[numerology]] a phone and tower negotiate, and in the design of any OFDM system such as Wi-Fi and LTE. It is one of the knobs behind the term numerology in 5G, and it fixes the symbol length and the cyclic prefix length.

## Related terms

- [[ofdm]]
- [[subcarrier]]
- [[frequency]]
- [[bandwidth]]

## Used in

No module or design uses this term yet.
