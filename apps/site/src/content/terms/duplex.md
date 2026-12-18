---
tier: working
domain: radio and signals
kind: concept
related: [duplex mismatch, csma/ca, ethernet frame, frequency]
last_reviewed: 2026-12-18
---

How a link carries both directions at once, either on separate frequencies or by taking turns in time.

## In plain terms

:::plain[In plain terms]
Duplex is how a link carries traffic in both directions. Half-duplex means only one side talks at a time: the other waits its turn, so the two share the single channel. Full-duplex means both sides can talk at once, usually by using separate frequencies or separate wires. A walkie-talkie is half-duplex; an ordinary phone call is full-duplex, because you can both speak at the same time.
:::

## A concrete example

A Wi-Fi channel is half-duplex: every station, including the [[access point]], competes for the same slice of spectrum and waits its turn, which is why a busy network slows down as more devices join. A wired phone call is full-duplex, and an Ethernet link is too, since a modern cable has separate pairs for sending and receiving. Cellular splits the two directions by frequency in one mode and by time slots in another, which is the difference between FDD and TDD.

## Where you meet it

You meet duplex in radio, where half-duplex is the default because spectrum is shared, and in wired links, where full-duplex is the default because the pairs run both ways. In Ethernet the two modes are unequal: a link that is full on one side and half on the other runs badly, a fault called a [[duplex mismatch]] that shows up as collisions and lost speed. The channel and the time slots, more than the hardware, decide which mode a link is in.

## Related terms

- [[duplex mismatch]]
- [[csma/ca]]
- [[ethernet frame]]
- [[frequency]]

## Used in

- [32 Radio and signals](/physical/radio-and-signals)
- [33 Ethernet and the physical layer](/physical/ethernet-and-phy)
