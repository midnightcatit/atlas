---
tier: working
domain: networking
related: [mac address, mtu, crc, fcs]
last_reviewed: 2026-12-18
---

A link-layer unit of data on Ethernet: a 14-byte header of MAC addresses and a type, a payload, and a checksum.

## In plain terms

:::plain[In plain terms]
The unit of data on an Ethernet link has a fixed shape. It opens with a 14-byte header holding the destination and source addresses and a type, then the payload being carried, then a 4-byte checksum at the end. The header is nearly the same on every link, which is why two machines on the same wire can read each other's packets, and the checksum lets the receiver catch a corrupted one.
:::

## A concrete example

A frame is at least 64 bytes and its payload is usually up to 1500, so a full frame is at most 1518 bytes with the header and checksum, or 1522 with a VLAN tag. That 1500 is the maximum transmission unit most networks assume. Send a larger block, such as a 9000-byte [[jumbo frame]], and every device along the path has to agree on the bigger size, or the packet is dropped.

## Where you meet it

You meet the [[ethernet frame]] in every wired network, from a home switch to a data-centre spine, and in the output of `tcpdump` or Wireshark, which prints the header field by field. The addresses in it are [[mac address|MAC addresses]], which identify the interfaces on the local link rather than the hosts at the ends of the internet. When a frame is too big for a link, the [[mtu]] setting decides whether it is split or refused.

## Related terms

- [[mac address]]
- [[mtu]]
- [[crc]]
- [[fcs]]

## Used in

- [18 Networking](/systems/networking)
- [33 Ethernet and the physical layer](/physical/ethernet-and-phy)
