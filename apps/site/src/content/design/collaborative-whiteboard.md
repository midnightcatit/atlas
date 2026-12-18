---
title: Design a collaborative whiteboard
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Shapiro et al., "Conflict-free Replicated Data Types", SSS, 2011
  - Figma Engineering, "How Figma's multiplayer technology works", 2019
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - IETF, RFC 6455, The WebSocket Protocol, 2011
---

A collaborative whiteboard runs a real-time multiplayer canvas with presence and conflict resolution. Many users draw, move, and resize objects at once, and each change must appear on every screen within a frame or two. The design is a live connection per user, a conflict-free model of the canvas, and a presence layer for cursors and selections.

:::plain[In plain terms]
Several people move shapes around a shared canvas at the same time. Everyone sees the changes almost instantly, and if two people drag the same shape, both screens settle on the same result. Cursors and selections are shown live, but they are not saved, because they are only about who is here now.
:::

## Requirements

- Many users edit one canvas in real time.
- Changes appear on every client within a frame or two.
- Concurrent edits to one object resolve the same way for everyone.
- Show live cursors, selections, and presence.
- Persist the canvas so a late joiner sees the current state.

Below the line: undo history, comments, and version snapshots. Latency is measured in frames, so edits apply locally first. Presence is ephemeral; the canvas is durable. Convergence, not a fixed order, is the correctness goal.

## Core entities

- **Canvas:** the set of objects, the durable state.
- **Object:** a shape with properties and a stable id.
- **Change:** a property update to one object.
- **Presence:** a live cursor, selection, and user identity, not persisted.

## API

```text
WS /v1/boards/{id}
<- { "change": { "obj": "o_1", "x": 40, "y": 90 }, "rev": 55 }
-> { "presence": { "user": "u_2", "cursor": [12, 8] } }
```

The change applies locally and is sent with its base revision. Presence is sent often and is never stored.

## High-level design

1. Each client holds a [[websocket]] to the board service.
2. A change applies locally and is sent to the server.
3. The server orders changes per object and broadcasts them to the room.
4. Presence is broadcast frequently and dropped when a user leaves.
5. The canvas is persisted as a snapshot plus a change log.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The canvas is a map of objects, and each object's properties are a small CRDT or a last-writer-wins register with a stable id, so a concurrent move resolves to one agreed value on every client. Presence is a separate, high-frequency channel with no durability, because a cursor is worthless a second later and persisting it would swamp the durable path. The failure that bites is a hot object, such as everyone dragging the same shape at once, so changes to one object are ordered per object and the durable write is batched, and a late joiner is sent a snapshot followed by the changes since.

## Check yourself

:::check[Why is presence kept on a separate channel with no durability?]
A cursor is worthless a second later, so persisting it would swamp the durable path with writes that do not matter. The object changes are the durable part, and each object's properties resolve to one agreed value on every client.
:::
