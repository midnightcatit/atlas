---
tier: working
domain: wireless
kind: concept
related: [central, peripheral, connection interval, supervision timeout]
last_reviewed: 2026-12-18
---

One scheduled exchange in a BLE link: the central sends, the peripheral answers, and both then sleep until the next one.

## In plain terms

:::plain[In plain terms]
In Bluetooth Low Energy the two sides do not talk continuously. They agree on a [[connection interval]], and every interval they wake up for one short exchange: the central sends, the peripheral replies, and both go back to sleep. Each of those exchanges is a [[connection event]]. Miss one and the link simply waits for the next, which is what keeps the radio, and the battery, so cheap.
:::

## A concrete example

With a connection interval of 15 milliseconds, a connection event might use one or two milliseconds of radio time, leaving the rest of the interval asleep, which pulls the average current down to microamps. A heart-rate strap sends a new reading once a second, so the great majority of the events carry nothing and are skipped, which BLE allows. If the peripheral misses events for longer than the [[supervision timeout]], often four seconds, the link is dropped and must be re-established.

## Where you meet it

You meet connection events in every BLE device: a watch syncing with a phone, a fitness strap streaming to an app, a beacon checking in with a hub. The schedule is the whole point of the design. The central picks the interval, so it trades responsiveness against battery life, and the missed-event count before a drop is set by the [[supervision timeout]]. It is scheduling, not streaming, and that is why BLE lasts months on a coin cell.

## Related terms

- [[central]]
- [[peripheral]]
- [[connection interval]]
- [[supervision timeout]]

## Used in

- [35 Bluetooth and BLE](/physical/bluetooth)
