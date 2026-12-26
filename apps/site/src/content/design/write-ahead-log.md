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

:::hurry[In a hurry]
A [[write-ahead log]] records each change to an append-only log before applying it. Because the log is ordered and sequential, writing it is fast, and after a crash it is the thing that rebuilds what was not yet applied. The log is the durability; the data file is just a materialised view of it, and recovery reads the log from the last checkpoint and replays the records after it. Acknowledging a write before the log is flushed is the trap: a crash right after loses an acknowledged write, which breaks the promise the client was given, so the log is flushed before the ack. And the recovery time is bounded by checkpoints: without them a restart replays the whole history, and the store is unavailable until it finishes, so a checkpoint is written often enough that recovery takes seconds, not minutes. The whole idea is to write the change down first, and to know how far back a restart would have to read.
:::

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

:::beginner[Like I'm new]
Think of a careful accountant who writes every change into a diary the moment it happens, and only later updates the official ledger. The diary is written straight through, one line after another, which is quick. If the office loses power, the accountant reads the diary from the last time the ledger was known to be correct and redoes the lines after it. That is a write-ahead log: write the change down first, apply it to the real file second.

The first idea is why writing down first matters. The diary is fast to append and survives a crash, so the moment a change is in the diary, it is safe. The official ledger is slower to update, so it is allowed to fall behind, and the diary is what fills the gap on restart.

The second idea is the promise to the customer. If the accountant says a change is done before it is in the diary, a crash right then would erase a change the customer was told had happened. So the diary is written to disk before the customer is told the change is finished.

The third idea is how long a restart takes. If the diary stretches back forever, restarting means redoing everything, and the office is shut while it catches up. So a checkpoint is written now and then, marking how far the ledger is definitely correct, and a restart only redoes the lines after the latest checkpoint.

The one idea: write the change down first so it survives, only then say it is done, and checkpoint so a restart is quick.
:::

Acknowledging a write before the log is flushed is the trap: a crash right after loses an acknowledged write, which breaks the promise the client was given. Flush the log before the ack.

Checkpoint often enough that recovery is seconds, not minutes. Without checkpoints, a restart replays the whole history, and the store is unavailable until it finishes.

## Check yourself

:::check[Why flush the log before acknowledging a write?]
Acknowledging first means a crash right after loses an acknowledged write, breaking the promise to the client. Checkpointing often enough keeps recovery to seconds, since without checkpoints a restart replays the whole history.
:::

:::quiz[What is a write-ahead log for?]
+ Recording a change before it is applied, so a crash can be recovered by replay
- Caching recent reads
- Compressing the data files
! The log is written and flushed before the change is acknowledged, so a crash after the ack can be replayed from the log.
:::
