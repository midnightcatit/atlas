---
tier: working
domain: quant
kind: mechanism
related: [sequence number, gap fill, ring buffer, order book]
last_reviewed: 2026-12-18
---

The part of a [[feed handler]] that tracks the last [[sequence number]] seen, so a missing message is detected rather than silently dropped.

## In plain terms

:::plain[In plain terms]
A [[sequencer]] is the small but essential part of a feed handler that watches sequence numbers. It remembers the last number it processed and compares each incoming message against it. Messages in order pass through, a gap triggers a request for the missing data, and duplicates are dropped. Without it, a lost message would leave the order book quietly wrong.
:::

## A concrete example

A feed handler receives message 1,002 and then 1,004. The sequencer sees the gap and marks the book stale, then asks the feed for the missing 1,003 or waits for the periodic snapshot. Once the missing message arrives and the book is rebuilt, it clears the stale flag and resumes. If a duplicate 1,002 arrives, the sequencer drops it so the book is not applied twice.

## Where you meet it

You meet a sequencer inside every exchange feed handler and market data client, where it is the code that guards correctness. The same idea appears in Kafka consumers tracking offsets and in log processors tracking a position. The exchange side also runs a sequencer that assigns the numbers in the first place. This rule belongs to [[market microstructure]], the study of how the order book behaves.

## Related terms

- [[sequence number]]
- [[gap fill]]
- [[ring buffer]]
- [[order book]]

## Used in

- [Market microstructure and order books](/quant/market-microstructure)
- [Matching engines and exchange protocols](/quant/matching-engines)
