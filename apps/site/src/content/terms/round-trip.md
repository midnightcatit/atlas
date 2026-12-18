---
tier: working
domain: quant
kind: metric
related: [tick-to-trade, colocation, latency, market impact]
last_reviewed: 2026-12-18
---

The full path from sending an order to receiving its result, the sum of every stage in between.

## In plain terms

:::plain[In plain terms]
A round trip is the complete journey of an order: out from the strategy, through the network to the exchange, into the [[matching engine]], back out, and home again as a confirmation. Its time is the sum of every stage, so the slowest stage dominates. In trading the round trip is the number a participant cares about, because it decides how far the market can move before the order lands.
:::

## A concrete example

A colocated strategy sends an order. The network hop to the exchange gateway takes about 5 microseconds, the gateway to the matching engine about 20, the match and acknowledge under 1, and the return path another 25, for a round trip near 50 microseconds. A strategy that is not colocated adds hundreds of microseconds of fiber, and the price can move in that window, which is the risk the number measures.

## Where you meet it

You meet round trip time in trading systems, in network tools such as ping and traceroute where RTT is the round trip time, and in the latency budget a market participant sets. Exchanges publish their own round-trip figures, and regulators ask firms to measure and monitor them.

## Related terms

- [[tick-to-trade]]
- [[colocation]]
- [[latency]]
- [[market impact]]

## Used in

- [Matching engines and exchange protocols](/quant/matching-engines)
