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

:::hurry[In a hurry]
Collaborative editing lets many editors change one document at once and converge, so two people who type in the same paragraph both end up with the same text and no keystroke is lost. An edit applies locally first, so the editor feels instant, and is sent with the revision it was based on. The server orders the operations and broadcasts them. The merge rule is the whole design: an operational transform rewrites a remote operation against the local pending ones so the intent survives, or a CRDT gives each character a stable identity and order, so any two replicas converge without a coordinator. Either way the operations are the truth and the text is derived, so a reconnect is a replay of what the client missed. The failure that bites is an offline editor that reconnects with a stale base, whose operations must be transformed against everything that landed so no keystroke is dropped. Presence and cursors are separate and ephemeral, held in memory and dropped when a session ends.
:::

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


:::beginner[Like I'm new]
Two people editing the same document at the same time is harder than it looks. Each one types in their own copy, the changes travel over the network, and they arrive out of order. Somehow both copies have to end up identical, with nothing lost, even if the two people typed in the same spot.

The way to hold it is to send edits, not whole documents, and to apply your own edit the moment you make it. Your editor feels instant because it never waits for the server, and the server's job is to put everyone's edits in one agreed order and send them out. When an edit comes back from someone else, the tricky part is that it was written for a slightly older version of the document than the one you now have, so it has to be adjusted against the edits you made in the meantime, so that its intent still makes sense in the new text. Two approaches do this: one rewrites the incoming edit to fit, and the other gives every character a permanent identity and a rule for ordering, so copies merge on their own.

Keeping the edits as the real record, with the visible text worked out from them, is what makes reconnecting simple: a returning editor just asks for the edits it missed and replays them. Think of two people editing a shared shopping list by sending each other notes like add milk after eggs, adjusting each note to fit the list as it has changed. The one idea to carry: send edits, order them with one agreed rule, and rebuild the text from them.
:::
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
