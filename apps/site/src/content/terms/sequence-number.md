---
tier: working
domain: quant
kind: concept
related: [sequencer, gap fill, log offset, tcp]
last_reviewed: 2026-12-18
---

A counter on every feed message, in order, so a gap shows a lost packet and a duplicate can be dropped.

## In plain terms

:::plain[In plain terms]
A [[sequence number]] is a counter attached to each message in a stream, so a receiver can put them in order and spot what is missing. If messages arrive numbered 100, 101 and 103, the receiver knows 102 was lost. If it sees 103 twice, it knows the second is a duplicate. The counter is how the receiver knows it has everything and in the right order.
:::

## A concrete example

A [[market data feed]] numbers every message. A [[feed handler]] keeps the last number it saw. When the next number arrives, it processes the message and advances. When it sees a jump, from 500 to 502, it knows 501 was lost and asks for a retransmission or the day's snapshot. When it sees a number at or below the last, it drops it as a duplicate. Gaps and duplicates are normal on an unreliable feed.

## Where you meet it

You meet sequence numbers in market data feeds such as [[ITCH]], in [[TCP]], where every byte is numbered so losses can be found and retransmitted, in Kafka, where each message has an offset, and in FIX, where every message has a sequence number. Any system that must detect loss on an unreliable link uses one.

## Related terms

- [[sequencer]]
- [[gap fill]]
- [[log offset]]
- [[tcp]]

## Used in

- [The trading path](/low-latency/trading-path)
