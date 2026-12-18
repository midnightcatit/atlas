---
title: A row, a page, an index
last_reviewed: 2026-12-18
references:
  - Martin Kleppmann, Designing Data-Intensive Applications
  - PostgreSQL Documentation, on indexes and MVCC
  - Arpaci-Dusseau and Arpaci-Dusseau, Operating Systems: Three Easy Pieces
---

The database is where the click becomes durable state. The service asks for a row and writes a new one, and the database turns those requests into index lookups, pages in memory, and eventually a record on a disk. The disk is slower than every layer above it, so the whole design is about not going there more than necessary.

:::plain[In plain terms]
A row is one record. A page is the block the database reads and writes at a time. An index is a sorted shortcut that finds the row without scanning the table. The disk is the slow part, and the [[page cache]] is the reason most reads do not reach it.
:::

## The row

A row is the unit the service reasons about: one order, one buyer, one item, one quantity. The service reads the buyer and the item, applies the rule, and inserts the order. The database enforces the schema and the keys, so the row cannot point at a buyer who does not exist.

The row is also the unit the transaction protects. If the order insert and the stock update must both happen or neither, they belong in one transaction. Module 43 covers the plan, the transaction, and the log that makes the write durable.

## The page

The database does not read one row from disk. It reads a page, a fixed-size block that holds many rows, because the device and the memory system work in blocks. A page already in memory is a buffer pool hit and costs a memory access. A page not in memory is a read from storage, and that is the slow path.

The page is the same idea as the [[cache line]] and the [[virtual memory]] page, one level up. The database manages its own cache of pages, and the operating system manages another underneath. A read that misses both goes to the device.

## The index

An index is a sorted structure that maps a key to the rows that hold it. Without one, finding one order among a million is a scan of every page. With one, the database walks a tree a few levels deep and reads only the pages it needs.

The index is not free. Every insert and update has to maintain it, so a table with many indexes writes more slowly. The right index is the one the [[query plan]] actually uses, not the one that looks useful. Module 43's `EXPLAIN` is how you check.

## The disk underneath

The durable copy is on an SSD or a disk. An SSD answers a random read in tens of microseconds, and a spinning disk in milliseconds, which is thousands of times slower than memory. The page cache and the buffer pool exist to keep the click away from that number. When they cannot, the click waits on a device, and module 14's I/O path is the explanation.

Under the database's code, the read is instructions and cache lines. That is the next station: the runtime and the machine that execute the query.
