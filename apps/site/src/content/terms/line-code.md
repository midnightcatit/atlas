---
tier: working
domain: radio and signals
kind: mechanism
related: [manchester encoding, dc balance, clock recovery, ethernet frame]
last_reviewed: 2026-12-18
---

The rule that turns bits into a voltage or light pattern on a wire, chosen so the receiver can recover the clock and the signal stays centered.

## In plain terms

:::plain[In plain terms]
On a wire, bits have to be sent as a pattern of voltages or pulses of light, and the rule that maps bits to that pattern is chosen to help the receiver. The receiver needs to know when each bit begins, so the pattern avoids long runs with no change, and it must stay near the middle on average so the signal does not drift toward one rail. Both concerns shape the code.
:::

## A concrete example

A [[line code]] like [[8b/10b]] maps each eight bits to ten, adding enough transitions to keep the receiver's clock locked and balancing the count of ones and zeros so the average voltage stays centred. [[manchester encoding|Manchester encoding]] goes further and puts a transition inside every single bit, which is simple and robust but doubles the rate. Faster links move to codes like 64b/66b, which add fewer extra bits because the signalling has improved.

## Where you meet it

You meet line codes at the bottom of every wired link: in Ethernet, USB, [[PCIe]] and fibre, where the physical layer has to be self-clocking so a receiver with no separate clock wire can still find the bit boundaries. It sits just above the [[clock recovery]] that the pattern makes possible, and just below the frames the link carries. When a link fails at the physical layer, the line code and its transitions are often where the trouble lies.

## Related terms

- [[manchester encoding]]
- [[dc balance]]
- [[clock recovery]]
- [[ethernet frame]]

## Used in

- [33 Ethernet and the physical layer](/physical/ethernet-and-phy)
