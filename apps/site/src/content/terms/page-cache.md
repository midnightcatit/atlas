---
tier: working
domain: operating systems
kind: mechanism
related: [virtual memory, demand paging, working set, solid-state drive]
last_reviewed: 2026-12-18
---

The kernel's copy of recently read file data, kept in memory so a repeat read never touches the device.

## In plain terms

:::plain[In plain terms]
When a program reads a file, the kernel keeps the data it read in spare memory. If the program reads the same part again, or another program reads the same file, the kernel serves it from that memory instead of going back to the disk. The [[page cache]] is this store of recently used file contents, and it is why a second read of a file is far faster than the first.
:::

## A concrete example

Reading a 1 GB file from a fast SSD the first time might take about two seconds, limited by the device. Reading it again takes a fraction of a second, because the kernel now holds it in RAM and copies it out at memory speed. The free command shows this as the buff/cache figure, which grows as files are read and shrinks only when memory is needed for something else.

## Where you meet it

You meet the page cache on every operating system. On Linux the numbers are visible in free, /proc/meminfo and vmstat; on macOS in the activity monitor's cached files. It is why warm reads are fast, why a benchmark can look far slower on its first run, and why a machine whose memory is full can still have plenty free.

## Related terms

- [[virtual memory]]
- [[demand paging]]
- [[working set]]
- [[solid-state drive]]

## Used in

- [Storage and I/O](/foundations/storage-and-io)
- [Build a key-value store](/build/key-value-store)
