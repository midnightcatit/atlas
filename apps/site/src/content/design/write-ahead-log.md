---
title: Write-ahead log
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 3
  - Martin Fowler and Unmesh Joshi, Patterns of Distributed Systems, 2023
  - PostgreSQL documentation, "Write-Ahead Logging (WAL)"
---

A [[write-ahead log]] records each change to an append-only log before applying it. Because the log is ordered and sequential, writing it is fast, and after a crash it is the thing that rebuilds what was not yet applied.

:::plain[In plain terms]
In plain terms, a [[write-ahead log]] records each change before it is applied, so a crash can be replayed from the log.
:::

## Requirements

- Make a change durable before it is applied to the data file.
- Recover the state after a crash by replaying the log.
- Bound recovery time, so a restart does not replay all history.

## Core entities

- **Log record:** one change, written before it is applied.
- **Flush:** forcing the log to disk so the record survives.
- **Checkpoint:** the point the data file is known to be current to.
- **Replay:** applying log records after a crash.

## High-level design

A write first appends a record to the log and flushes it, then applies the change to the data file. If the process crashes, recovery reads the log from the last checkpoint and replays the records after it, rebuilding anything that was not applied.

The log is the durability; the data file is a materialised view of it.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

Acknowledging a write before the log is flushed is the trap: a crash right after loses an acknowledged write, which breaks the promise the client was given. Flush the log before the ack.

Checkpoint often enough that recovery is seconds, not minutes. Without checkpoints, a restart replays the whole history, and the store is unavailable until it finishes.

## Check yourself

:::check[Why flush the log before acknowledging a write?]
Acknowledging first means a crash right after loses an acknowledged write, breaking the promise to the client. Checkpointing often enough keeps recovery to seconds, since without checkpoints a restart replays the whole history.
:::
