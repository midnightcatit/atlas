---
tier: working
domain: hardware
kind: mechanism
platform: SmartNIC
related: [offload, dpdk, kernel bypass, nic]
last_reviewed: 2026-12-18
---

A network card with a programmable engine, so parsing, filtering, and steering of packets happen on the card instead of on the host CPU.

## In plain terms

:::plain[In plain terms]
A [[SmartNIC]] is a network card that can run code of its own. Instead of every packet interrupting the main CPU so software can decide where it goes, the card parses and filters packets itself and steers them to the right place, or handles some of them entirely. The host CPU is freed for other work and the network path gets shorter.
:::

## A concrete example

A server receiving 40 million packets a second spends a large share of its CPU just handling interrupts and queues. A SmartNIC can classify packets by flow, drop unwanted traffic, and forward virtual-machine traffic between hosts without the host CPU seeing each packet. In cloud networking that offload can give the host one or two whole cores back and cut latency for the traffic the card handles.

## Where you meet it

You meet SmartNICs in cloud data centers, where providers use them to run their virtual network and storage offloads, and in the NVIDIA BlueField, AMD Pensando and Intel cards. They also appear in storage arrays and firewalls. The idea overlaps with [[dpdk|DPDK]] and [[kernel bypass]], except the offload runs on the card rather than the host.

## Related terms

- [[offload]]
- [[dpdk]]
- [[kernel bypass]]
- [[nic]]

## Used in

- [Hardware acceleration](/low-latency/hardware-acceleration)
- [Build an inference service](/build/inference-service)
