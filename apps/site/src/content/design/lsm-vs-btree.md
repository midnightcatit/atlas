---
title: LSM tree versus B-tree
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 3
  - Patrick O'Neil et al., "The Log-Structured Merge-Tree (LSM-Tree)", 1996
  - RocksDB documentation, rocksdb.org
---

LSM trees and B-trees are the two main ways a database stores sorted keys on disk. A [[B-tree]] updates pages in place; an [[LSM tree]] appends and merges later. The write path is the difference, and it decides which workload each engine suits.

:::hurry[In a hurry]
An [[LSM tree]] and a [[B-tree]] are the two main ways a database stores sorted keys on disk, and they differ only in the write path. A B-tree updates the page a key belongs to and keeps the tree balanced, so a read is one path to one page, which suits read-heavy point lookups, while a write pays a seek to update that page in place. An LSM tree appends writes to files and merges them later in the background, so the write is a fast sequential append, which suits write-heavy ingest, while a read may have to check several files. The failure that bites is compaction that falls behind: unmerged files pile up, reads slow as they check more of them, and disk fills with duplicates of the same key. The trade-off is choosing by workload, not reputation, since the two engines sit behind the same [[SQL]], and the write and read mix is what picks between them.
:::

:::plain[In plain terms]
In plain terms, an LSM tree appends writes and merges them later, while a [[b-tree]] updates pages in place. The write path is the difference.
:::

## Requirements

- Store sorted keys on disk so a lookup and a range scan are fast.
- Keep writes durable without rewriting the whole file.
- Balance read cost against write cost for the workload.

## Core entities

- **Page:** a fixed block a B-tree reads and writes in place.
- **Memtable:** the in-memory buffer an LSM fills before flushing.
- **SSTable:** an immutable sorted file an LSM flushes to disk.
- **Compaction:** the background merge of SSTables.

## High-level design


:::beginner[Like I'm new]
A database that stores data by key has to keep those keys in order on disk, and there are two common ways to do it. They are named after the shapes they use, a tree that stays balanced, and a structure that keeps merging sorted runs. The difference shows up when data is written.

The first, the [[balanced tree]], updates the exact spot on disk where the key belongs. Finding a key later is a single trip down the tree, which is fast. Writing, though, has to jump to that spot and change it, which is slower. The second, the merged structure, never changes an existing spot; it writes new data to the end of a file and later merges those files together in the background, like combining sorted lists. Writing is a fast, straight-line append, but reading a key may mean checking several of the files that have not been merged yet.

So the two suit different jobs. If a system reads single keys far more than it writes, the balanced tree wins. If it takes in a huge amount of writes, the merged structure wins, as long as the background merging keeps up. If merging falls behind, the files pile up, reads slow down, and disk fills with old copies. Think of a card index that you either edit in place or keep as a stack of sorted lists you periodically merge: editing is quick to read but slow to change, and appending is quick to change but slow to read until you merge. The one idea to carry: pick by the mix of reads and writes, and watch the background merging.
:::
A B-tree keeps a [[balanced tree]] of pages and updates the page a key belongs to, which is a seek. An LSM tree writes to a memtable and to a [[write-ahead log]], flushes the memtable as an immutable file, and merges files in the background, so the write is a sequential append.

The write is durable once the log is flushed, not when the memtable reaches disk. The B-tree read finds the page in one path; the LSM read may check several files.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Choosing by reputation is the trap; choose by the workload. An LSM suits write-heavy ingest, where sequential writes and background compaction shine. A B-tree suits read-heavy point lookups, where one path to a page is worth the slower write.

The LSM risk is compaction that cannot keep up. When writes outrun it, unmerged files pile up, reads slow as they check more of them, and disk fills with duplicates.

## Check yourself

:::check[Why choose an LSM tree or a B-tree by the workload rather than by reputation?]
An LSM suits write-heavy ingest, where sequential writes and background compaction shine, and a B-tree suits read-heavy point lookups. The LSM risk is compaction that cannot keep up, which slows reads and fills disk with unmerged files.
:::

:::quiz[Which storage engine suits write-heavy ingest?]
+ An LSM tree, with sequential writes and background compaction
- A B-tree, with in-place updates
- Neither; both write at the same rate
! An LSM buffers writes and flushes them in order, which suits ingest. A B-tree updates in place, which suits read-heavy point lookups.
:::
