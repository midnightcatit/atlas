---
tier: working
domain: distributed systems
kind: mechanism
related: [replicated log, write-ahead log, log offset, event sourcing]
last_reviewed: 2026-12-18
---

Rebuilding state by applying the ordered event log again, used to recover a replica after a gap or a restart.

## In plain terms

:::plain[In plain terms]
Replay is rebuilding a system's state by reading its ordered log of events again and applying them in order. A node that was down, or a new replica being added, starts from a known point and replays the events it missed until it catches up. Because the log has one agreed order, replay produces the same state on every node.
:::

## A concrete example

A [[replicated log]] holds commands numbered 1 to 10,000. A replica crashes after applying up to 7,200. On restart it reads its last applied index from disk, resets its state, and replays commands 7,201 to 10,000, then continues with new ones. A brand new replica replays from the start, or from a recent snapshot plus the log after it, which is far faster than replaying a year of history.

## Where you meet it

You meet replay in every log-based system: Kafka consumers replay a topic from an offset, databases replay their [[write-ahead log]] after a crash, and consensus systems such as etcd and [[Raft]] replicate by replaying the log. Event-sourced applications rebuild a view by replaying events, and a replay tool reruns history with fixed logic.

## Related terms

- [[replicated log]]
- [[write-ahead log]]
- [[log offset]]
- [[event sourcing]]

## Used in

- [Matching engines and exchange protocols](/quant/matching-engines)
