---
tier: working
domain: storage
kind: mechanism
platform: SSD
related: [iops, seek time, block device, page cache]
last_reviewed: 2026-12-18
---

A storage device with no moving parts, built from flash memory, so a random read is fast and its cost barely depends on where the data sits.

## In plain terms

:::plain[In plain terms]
A [[solid-state drive|solid-state drive]] stores data in flash memory chips and has no spinning disk or moving head. Because there is no mechanical seek, reading a random block costs almost the same as reading the next one, unlike a hard disk where the head must travel. That is why an SSD removes the [[seek time|seek time]] that dominated disk performance for decades, and why databases were rewritten to take advantage of it.
:::

## A concrete example

A hard disk reading random 4 KB blocks might do about 150 input and output operations a second, because each one waits for the head to move. A modern NVMe SSD does hundreds of thousands a second, so a query that touches scattered rows goes from milliseconds to microseconds. A sequential read is still faster on both, because the drive works on many blocks at once, but the gap is far smaller than on disk.

## Where you meet it

You meet SSDs in almost every laptop and server now, as SATA drives or as NVMe drives on the [[PCIe]] bus. Cloud providers sell them as provisioned [[iops|IOPS]] storage, and choosing between SSD and hard disk is a cost and latency decision in storage design. Databases tune their write patterns for flash, and wear leveling spreads writes to extend the drive's life.

## Related terms

- [[iops]]
- [[seek time]]
- [[block device]]
- [[page cache]]

## Used in

- [Storage and I/O](/foundations/storage-and-io)
- [Build a key-value store](/build/key-value-store)
