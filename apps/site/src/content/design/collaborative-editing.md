---
title: Design collaborative editing
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Shapiro et al., "Conflict-free Replicated Data Types", SSS, 2011
  - Ellis and Gibbs, "Concurrency Control in Groupware Systems", SIGMOD, 1989
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Google, "What's different about the Google Docs editor", 2021
---

Collaborative editing lets many editors change one document at once and converge. Two people type in the same paragraph, their edits cross on the network, and both must end up with the same text, with no lost keystrokes.

:::plain[In plain terms]
Two people edit the same document, and their changes arrive out of order. Everyone must end up with the identical text, even if two people typed in the same spot at once. The system orders the edits with a rule everyone agrees on, so the document converges.
:::

## Requirements

- Many editors change one document in real time.
- Concurrent edits converge to the same result on every client.
- An editor's own changes apply immediately, without waiting for the server.
- The document survives a disconnect and a reconnect.
- The final document is durable and versioned.

Below the line: cursors, presence, comments, and history. Latency is the constraint, so edits apply locally first. Correctness means convergence, not a particular order, so the merge rule is the core of the design.

## Core entities

- **Document:** the text and its version history.
- **Operation:** one edit, such as an insert or a delete at a position.
- **Revision:** a version of the document, the reference for an operation.
- **Session:** one editor's connection and its pending operations.

## API

```text
WS /v1/docs/{id}
<- { "op": "insert", "pos": 42, "text": "x", "rev": 918 }
-> { "ack": 919 }
```

The client applies an operation locally, sends it with the revision it was based on, and the server orders it and broadcasts to the others.

## High-level design

1. Each editor holds a [[websocket]] to the document service.
2. An edit applies locally at once and is sent with its base revision.
3. The server orders operations and broadcasts them to the other editors.
4. A client that is behind transforms the incoming operation against its pending ones.
5. The document is persisted periodically and on every revision boundary.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The merge rule is the design. An operational transform rewrites a remote operation against the local ones so the intent survives, while a CRDT makes each character carry a stable identity and an order, so any two replicas converge without a coordinator. Either way, the operations are the truth and the text is derived, so a reconnect is a replay of the operations the client missed. The failure that bites is the offline editor that reconnects with a stale base: its operations are transformed against everything that landed, or merged as a CRDT, so no keystroke is lost, and the document converges. Presence and cursors are separate and ephemeral, held in memory and dropped when a session ends.

## Check yourself

:::check[Why are the operations the truth and the text derived?]
So a reconnect is a replay of the operations the client missed and the document converges. Either a transform rewrites a remote operation against the local ones, or a CRDT gives each character a stable identity and order, so no keystroke is lost.
:::
