---
tier: working
domain: wireless
kind: mechanism
related: [enodeb, gnodeb, base station, resource block]
last_reviewed: 2026-12-18
---

Moving a phone from one [[base station]] to another while keeping its session alive, which costs a brief interruption.

## In plain terms

:::plain[In plain terms]
Handover is moving a phone from one tower to another without dropping the call or the download. As you move, the network watches your signal and picks a better tower, prepares it to take over, and switches your connection across. There is a short interruption while the switch happens, kept small enough that a voice call barely notices.
:::

## A concrete example

A call in a moving car: the serving base station sees the signal from the neighbouring tower grow stronger and asks the network to prepare a handover. The next tower is made ready, then the switch happens, a break of roughly thirty to fifty milliseconds in which the data pauses and resumes. A voice packet lost in that gap is concealed by the codec, so the listener hears nothing. Older CDMA networks could even hold both towers at once, a soft handover that avoids the break entirely.

## Where you meet it

You meet handover in every cellular network, on every call made from a moving car, and in the logging that shows a session riding across towers. It is the reason a phone call survives a drive along a motorway and a video call stutters only for an instant at a boundary. The work is done by the base stations and the core between them, which coordinate so the session moves as one continuous connection rather than ending and restarting.

## Related terms

- [[enodeb]]
- [[gnodeb]]
- [[base station]]
- [[resource block]]

## Used in

- [Cellular networks](/physical/cellular)
