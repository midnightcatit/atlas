---
tier: working
domain: data
related: [log-structured merge, lsm tree, transaction, acid]
last_reviewed: 2026-12-18
---

A log the database appends a change to and flushes before the page itself changes, so a crash can be replayed or undone on restart.

## In plain terms

:::plain[In plain terms]
A [[write-ahead log]] is a record of changes a database writes and flushes before it changes the actual data pages on disk. If the machine crashes after the log entry is safe but before the page is written, the database replays the log on restart and reaches the right state. It is the trick that makes a fast in-memory or [[page cache]] safe, by ensuring nothing is lost as long as the log survived.
:::

## A concrete example

A bank transfer updates two accounts. The database writes a log record describing both changes and flushes it to disk, then updates the pages in memory and lets the operating system write them later. If power fails right after the log flush, the database reads the log on restart, sees the transfer, and applies it to the pages, so the accounts are consistent. Grouping many small writes into one log flush is also what makes a database fast.

## Where you meet it

You meet write-ahead logs in almost every database: PostgreSQL's WAL, MySQL's redo log, SQLite's journal, and the log in Kafka and etcd. It also underlies crash recovery in file systems and key-value stores. Log-structured designs take the idea further, using the log as the main storage rather than a side record.

## Related terms

- [[log-structured merge]]
- [[lsm tree]]
- [[transaction]]
- [[acid]]

## Used in

- [Write-ahead log](/design/write-ahead-log)
- [Databases and data modeling](/software/databases)
