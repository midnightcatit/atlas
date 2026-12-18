---
tier: working
domain: cloud
kind: mechanism
related: [durability, fault domain, object storage, replication]
last_reviewed: 2026-12-18
---

Splitting data into fragments plus parity, so any large enough subset rebuilds the whole, storing protection for less space than full copies.

## In plain terms

:::plain[In plain terms]
Instead of storing several full copies of a file, you split it into pieces and add a few extra pieces worked out from them. Any large enough subset of the pieces rebuilds the whole, so you can lose several pieces and still recover. The trick is that the extra pieces cost far less space than keeping two or three complete copies, while protecting against the same number of losses.
:::

## A concrete example

Split a file into ten data pieces and add four parity pieces, for fourteen in total. Any ten of the fourteen rebuild the file, so up to four can be lost. The storage cost is 1.4 times the file, where three full copies cost three times. Spread the fourteen pieces across separate disks or racks, or [[fault domain|fault domains]], and the loss of any four in one place still leaves enough to reconstruct, which is why large object stores use this instead of copies.

## Where you meet it

You meet [[erasure coding]] inside cloud [[object storage]], in distributed file systems like Ceph and HDFS, and in the RAID levels that protect a disk array. It is the reason a durable store can promise to survive the loss of several disks while storing far less than three copies of everything. The trade is on the read and rebuild side: reconstructing a lost piece takes computation and reads from several others, which is cheap when losses are rare but real when a disk dies.

## Related terms

- [[durability]]
- [[fault domain]]
- [[object storage]]
- [[replication]]

## Used in

- [50 Storage](/cloud/cloud-storage)
- [59 The trade-offs](/mental-model/the-tradeoffs)
