---
tier: working
domain: wireless
kind: mechanism
related: [gnodeb, epc, resource block, handover]
last_reviewed: 2026-12-18
---

The LTE [[base station]], the node that talks to phones over the air and to the core over a wired link.

## In plain terms

:::plain[In plain terms]
An [[eNodeB]] is the LTE base station: the radio tower a phone connects to. On one side it speaks the air interface to the phones in range; on the other it talks to the mobile core over a wired link. It schedules who gets which slice of the radio, and as you move it hands your session to the next tower so the call or download carries on.
:::

## A concrete example

A single tower covers roughly one to ten kilometres and serves hundreds of phones at once. It divides the band into small resource blocks and hands them out many times a second, deciding who transmits when. When you drive out of range, the network transfers your session to a neighbouring tower in tens of milliseconds, a handover quick enough that a call barely notices, and the core sees one continuous session rather than two.

## Where you meet it

You meet the eNodeB wherever there is a 4G signal, in the tower at the end of the street and the small cells on a building. It is the bridge between the radio and the wired core, the part that runs the air protocol and the scheduling. In 5G the same role is played by the [[gNodeB]], and the core it connects to, the [[epc|Evolved Packet Core]], is the packet network that carries your traffic to the internet.

## Related terms

- [[gnodeb]]
- [[epc]]
- [[resource block]]
- [[handover]]

## Used in

- [Cellular networks](/physical/cellular)
- [32 Radio and signals](/physical/radio-and-signals)
