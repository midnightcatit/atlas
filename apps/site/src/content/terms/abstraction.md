---
tier: working
domain: software engineering
kind: concept
related: [interface, module, information hiding, hash table]
last_reviewed: 2026-12-18
---

A name that stands for a job and hides the details behind it, so the caller and the implementation can change independently.

## In plain terms

:::plain[In plain terms]
An abstraction is a name for a job that hides how the job is done. You call `sort(list)` and get a sorted list back; which algorithm ran is not your concern. The name is really a contract: what goes in and what comes out. Because the inside can change while the name stays the same, the code that calls it does not need to change when the code that does the work does.
:::

## A concrete example

A file is an abstraction. The call `read(fd, buf, n)` returns up to n bytes whether those bytes come from a spinning disk, an SSD, a network mount, or the kernel's own cache in memory. The same call works on all of them because the operating system hides the device behind the file descriptor. Swap the disk for an SSD and the calling code is unchanged; only the timing moves, from about 5 ms per seek to under 0.1 ms.

## Where you meet it

You meet abstractions everywhere once you look. A [[hash table]] hides its collision handling behind `get` and `put`, a network [[socket]] hides retransmissions behind `send`, and a database hides its storage engine behind [[SQL]]. Each one is a name over a machine. The craft of design is choosing the seam, the boundary where the details are hidden, so that a change stays on one side of it.

## Related terms

- [[interface]]
- [[module]]
- [[information hiding]]
- [[hash table]]

## Used in

- [40 Software design](/software/software-design)
- [60 The abstraction stack](/mental-model/the-abstraction-stack)
