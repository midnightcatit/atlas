---
tier: working
domain: wireless
kind: concept
related: [gnss, trilateration, pseudorange, almanac]
last_reviewed: 2026-12-18
---

The United States global positioning system, a [[constellation]] of satellites that broadcast time for positioning.

## In plain terms

:::plain[In plain terms]
[[GPS]] is the American satellite navigation system: a set of satellites broadcasting very precise time. A receiver measures how long each satellite's signal took to arrive, which gives its distance, and combines distances to several satellites to work out both where it is and what time it is. It never sends anything back, so a receiver only listens.
:::

## A concrete example

Around thirty satellites orbit at about twenty thousand kilometres, each broadcasting on the L1 frequency near 1575 megahertz. A receiver needs four satellites to get a fix: three fix the position in space, and the fourth corrects its own clock, which is far cheaper than the atomic clocks the satellites carry. A phone gets to within about five metres in a few seconds once it has the satellites' positions, which it reads from a broadcast that repeats every twelve and a half minutes.

## Where you meet it

You meet GPS in phones, cars, watches, and survey gear, usually alongside other systems under the umbrella of [[gnss]], which adds Europe's Galileo, Russia's GLONASS, and China's BeiDou. The receiver listens for satellites, measures the travel time of each signal, and solves for position. Accuracy improves with tricks like a reference station, and the raw measurements are the [[pseudorange]] from the code and the finer phase of the carrier.

## Related terms

- [[gnss]]
- [[trilateration]]
- [[pseudorange]]
- [[almanac]]

## Used in

- [Positioning and satellite](/physical/positioning-and-satellite)
- [32 Radio and signals](/physical/radio-and-signals)
