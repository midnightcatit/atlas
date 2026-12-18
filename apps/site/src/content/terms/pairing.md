---
tier: working
domain: wireless
kind: mechanism
related: [nonce, hmac, key derivation function, salt]
last_reviewed: 2026-12-18
---

The one-time exchange by which two Bluetooth devices agree on keys and become able to encrypt the link.

## In plain terms

:::plain[In plain terms]
Bluetooth pairing is the first-time setup between two devices, such as a phone and earbuds. During it the two sides exchange information and agree on a set of keys, so later connections can be encrypted without repeating the setup. After pairing, the devices remember each other and reconnect by looking up those stored keys.
:::

## A concrete example

You put a new pair of earbuds in pairing mode and tap them in the phone's Bluetooth settings. The two devices confirm a six-digit code, then derive a long-term key and store it. The connection's data is encrypted with keys refreshed from that pairing. Because the key is remembered, opening the case later reconnects the earbuds in a second with no code.

## Where you meet it

You meet pairing whenever you add a keyboard, earbuds, a car stereo or a fitness tracker over Bluetooth. The code or "just works" prompt is the visible part; underneath, the devices run a key agreement from the Bluetooth specification. A device that will not pair often has stale keys, and "forget this device" clears them so pairing can start fresh.

## Related terms

- [[nonce]]
- [[hmac]]
- [[key derivation function]]
- [[salt]]

## Used in

- [Bluetooth and BLE](/physical/bluetooth)
