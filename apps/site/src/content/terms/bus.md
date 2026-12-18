---
tier: working
domain: hardware
kind: mechanism
related: [dma, interrupt, memory-mapped i/o, pcie]
last_reviewed: 2026-12-18
---

A shared set of wires and a protocol that devices use to move data and addresses between each other and memory.

## In plain terms

:::plain[In plain terms]
A bus is a shared path for data and addresses that many devices use in turn. Rather than wiring every device to every other one, they all connect to the same set of lines and follow a protocol to decide who may use it next. The sharing is what makes it cheap, and the waiting for a turn is what makes it a bottleneck when too many devices want it at once.
:::

## A concrete example

A 64-bit wide bus running at 100 MHz moves eight bytes every cycle, so about 800 megabytes per second, and every device on it shares that figure. When one device transfers, the others wait their turn. This is why the older shared parallel buses inside computers gave way to faster serial links: PCI Express is a point-to-point bus between a device and the chipset, so a graphics card no longer competes with a disk for the same wires.

## Where you meet it

You meet a bus whenever hardware talks to hardware: the memory bus between the processor and RAM, [[PCIe]] slots for cards and drives, and smaller buses like I2C and SPI on a circuit board. Devices often move bulk data by [[dma]], letting the bus controller copy straight to memory, then raise an [[interrupt]] when done so the processor does not have to watch. A register on a device is reached through [[memory-mapped i/o]], so writing to an address is writing to the device.

## Related terms

- [[dma]]
- [[interrupt]]
- [[memory-mapped i/o]]
- [[pcie]]

## Used in

- [14 Storage and I/O](/foundations/storage-and-io)
