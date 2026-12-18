---
tier: working
domain: wireless
kind: role
related: [peripheral, connection event, gatt, connection interval]
last_reviewed: 2026-12-18
---

In BLE, the device that owns the clock and starts the connection, usually a phone or a hub.

## In plain terms

:::plain[In plain terms]
In Bluetooth Low Energy, the central is the side that starts and leads the connection. It owns the timing: it sets the schedule of every exchange and decides when the two sides talk. The other side, the peripheral, only answers when the central speaks. A phone talking to a watch or a sensor is usually the central, and because it drives the schedule it also controls how often the two wake up.
:::

## A concrete example

A phone, acting as the central, connects to a heart-rate strap, the peripheral, and the two agree on a connection interval of 15 milliseconds. Every interval the phone sends a small packet and the strap replies, then both radios sleep until the next one. Because the phone chose that 15 millisecond value, it decides the battery cost on both ends: a longer interval means less radio time and a longer battery, at the price of slower answers.

## Where you meet it

You meet the central role in every BLE link: a phone to earbuds, a hub to a fitness tracker, a laptop to a keyboard. The role also decides who is the GATT client and who is the server, since the central usually asks and the peripheral holds the data. The same chip can switch roles: a laptop is the central to its mouse but a peripheral when it syncs to a phone.

## Related terms

- [[peripheral]]
- [[connection event]]
- [[gatt]]
- [[connection interval]]

## Used in

- [35 Bluetooth and BLE](/physical/bluetooth)
