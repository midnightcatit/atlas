---
tier: working
domain: wireless
kind: mechanism
related: [retry, jitter, timeout, thundering herd]
last_reviewed: 2026-12-18
---

A random wait, counted in slot times, that a station serves before transmitting so two stations rarely start together.

## In plain terms

:::plain[In plain terms]
Backoff is a deliberate pause before a retry. After a failure, waiting a little and trying again is fine, but if every client waits the same amount they all retry at once and flatten the server. Backoff fixes that by waiting longer after each failure and adding a random amount each time, so the retries spread out instead of arriving together.
:::

## A concrete example

A client that fails to reach a service might wait 100 milliseconds, then 200, then 400, doubling each attempt up to a cap of 30 seconds. Adding jitter, a random shift of up to a second, keeps two clients from staying in step. Wi-Fi uses the same idea in miniature: after a collision a station waits a random number of 9-microsecond slots, from 0 to 15 at first, doubling the range after each further collision.

## Where you meet it

You meet backoff in every well-built network client: the AWS SDK, Google's API clients, and most [[HTTP]] libraries ship an [[exponential backoff]] with jitter. [[TCP]] retransmits on an increasing timer after a lost segment, and Wi-Fi's carrier-sense access runs backoff before every single frame. It is the standard defence against a [[thundering herd]], where thousands of clients hammer a service the moment it recovers.

## Related terms

- [[retry]]
- [[jitter]]
- [[timeout]]
- [[thundering herd]]

## Used in

- [Retry and backoff](/design/retry-and-backoff)
- [34 WiFi and 802.11](/physical/wifi)
