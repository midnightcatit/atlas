---
tier: working
domain: networking
kind: mechanism
related: [socket, tcp, nic, packet]
last_reviewed: 2026-12-18
---

The kernel code that receives and sends packets, walking them up and down the protocol layers and matching them to sockets.

## In plain terms

:::plain[In plain terms]
The [[network stack]] is the layer of the operating system that turns signals on a wire into bytes a program can read. When a packet arrives, the network card signals the CPU, the kernel reads the packet, checks its headers layer by layer, and hands the payload to the program that owns the matching socket. Sending runs the same path in reverse: a program writes bytes to a socket, and the kernel wraps them in [[TCP]], IP and Ethernet headers before the card transmits them.
:::

## A concrete example

A browser opens one encrypted connection to a server. The request leaves as a few hundred bytes of [[HTTP]]; the kernel adds a 20-byte TCP header, a 20-byte IP header and a 14-byte Ethernet header, about 54 bytes of overhead per packet. On the way back, each reply packet climbs from the card driver to the IP layer, then TCP, then into a socket buffer the browser reads. A 1,500-byte [[ethernet frame|Ethernet frame]] therefore carries at most about 1,460 bytes of payload after those headers.

## Where you meet it

You meet it whenever a program calls connect, send or recv, and in the tools that show it: ss and netstat list the sockets the stack tracks, tcpdump and Wireshark read packets as they pass, and strace on a network program shows the read and write calls the stack serves. Load balancers, web servers and every container runtime sit on top of it.

## Related terms

- [[socket]]
- [[tcp]]
- [[nic]]
- [[packet]]

## Used in

- [Networking](/systems/networking)
- [The kernel network stack and kernel bypass](/systems/kernel-bypass)
