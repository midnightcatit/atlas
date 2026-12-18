---
tier: working
domain: hardware
kind: mechanism
related: [interrupt, napi, dpdk, kernel bypass]
last_reviewed: 2026-12-18
---

Checking a device over and over to see if it is ready, instead of waiting to be told.

## In plain terms

:::plain[In plain terms]
Polling is a way for a program to learn whether a device has data ready: it asks the device again and again in a loop. The alternative is an interrupt, where the device signals the CPU only when something happens. Polling keeps the CPU busy asking, but the answer comes back the instant the device is ready, with no delay while a signal travels and a handler runs.
:::

## A concrete example

A network driver has two choices when waiting for the next packet. In interrupt mode the CPU sleeps and the card raises an interrupt per packet, but the wake-up and handling cost a few microseconds each. In polling mode the driver spins reading the card's queue. Under a heavy load of a million packets a second, polling wins because the CPU would be interrupted continuously anyway. Under a light load, it wastes a whole core doing nothing.

## Where you meet it

You meet polling in device drivers, where Linux's [[NAPI]] switches between interrupt and poll mode by load, and in user-space networking such as [[dpdk|DPDK]], where a core polls the [[NIC]] in a tight loop for the lowest latency. You also meet it in web clients that ask a server "any new data?" on a timer, the pattern called long polling.

## Related terms

- [[interrupt]]
- [[napi]]
- [[dpdk]]
- [[kernel bypass]]

## Used in

- [Storage and I/O](/foundations/storage-and-io)
- [The kernel network stack and kernel bypass](/systems/kernel-bypass)
