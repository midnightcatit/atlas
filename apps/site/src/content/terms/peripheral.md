---
tier: working
domain: wireless
related: [pairing, polling, interrupt]
last_reviewed: 2026-12-18
---

In BLE, the device that advertises and is connected to, usually the small battery-powered thing.

## In plain terms

:::plain[In plain terms]
BLE splits every connection into two roles by convention. The peripheral is the smaller side, such as a sensor, earbud or fitness band, that broadcasts a signal saying it is available and then waits to be connected to. The other side, the central, decides when to connect and asks for data. The naming is about who waits and who initiates, not about which device is more capable.
:::

## A concrete example

A heart-rate strap is a peripheral. It advertises a name and a service identifier; a watch or phone acting as the central scans, finds it, connects, and subscribes to the heart-rate measurement. From then on the strap sends a reading about once a second over the connection, drawing only a few milliwatts, while the phone decides when to read or disconnect.

## Where you meet it

You meet the term in the Bluetooth Low Energy specification and in the APIs built on it: Apple's CoreBluetooth, Android's BluetoothLeScanner and [[GATT]] client, and embedded stacks such as Zephyr and BlueZ. A fitness tracker, a smart lock and a temperature sensor are typically peripherals, paired with a phone as the central.

## Related terms

- [[pairing]]
- [[polling]]
- [[interrupt]]

## Used in

No module or design uses this term yet.
