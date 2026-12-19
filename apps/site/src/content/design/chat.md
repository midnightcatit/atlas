---
title: Design a chat service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - IETF, RFC 6455, The WebSocket Protocol, 2011
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - WhatsApp Engineering, "1 million is so 2011", 2011
  - Betsy Beyer, Chris Jones, Jennifer Petoff and Niall Richard Murphy, Site Reliability Engineering, O'Reilly, 2016
---

Chat is a delivery problem wearing a messaging UI. The messages are small and the storage is modest. What makes it hard is that each message must arrive once and in order, to a client that may be offline, over a connection that may drop mid-send, and that expects the same history when it reconnects.

:::hurry[In a hurry]
Chat is a delivery problem wearing a messaging UI. The messages are tiny and the storage is modest; what makes it hard is that each message must arrive once and in order, to a client that may be offline, over a connection that may drop mid-send, and the client expects the same history when it reconnects. Each client holds one [[websocket]] to a gateway, and every message gets a per-conversation [[sequence number]], which is the ordering authority: the client sorts frames by it and spots a duplicate. Ack is on delivery, never on send, so a drop mid-flight is retried rather than lost, which is the difference between [[exactly-once]] and a gap. When a client is offline its messages wait in a durable backlog and replay on reconnect, and the client tracks the highest contiguous sequence it has applied, buffering a later one and fetching the gap. A group message fans out through a log so the sender does not wait on every member. The hard part is exactly-once across reconnects and regions.
:::

:::plain[In plain terms]
Two phones must agree on the exact order of a conversation, even when one is offline for hours and the network drops mid-send. The design keeps one live connection per client, numbers every message so the receiver can sort and spot duplicates, and stores the backlog durably so a reconnect replays it once.
:::

## Requirements

- A user sends a message to one person or a group; recipients see it in order.
- Delivery is exactly once from the reader's point of view: no gaps, no repeats.
- A client that was offline gets the messages it missed, in order, on reconnect.
- Sent, delivered, and read receipts, and typing and presence indicators.
- A group message reaches every member once without the sender waiting on all of them.

Below the line: media messages, end-to-end encryption, and multi-device sync. The messages are tiny and the volume is enormous, so the read and write paths are cheap; the ordering and the reconnects are not.

## Core entities

- **User and device:** the account and each connection it holds, with a session that can drop and resume.
- **Conversation:** a one-to-one or group thread, the unit ordering is defined against.
- **Message:** `(conv_id, seq, sender_id, body, sent_at)`, where `seq` is a per-conversation [[sequence number]].
- **Delivery state:** per-recipient ack for delivered and read, kept so receipts survive a reconnect.
- **Presence:** who is online and typing, ephemeral, held in memory with a short time to live.

## API

Send and receive over a [[websocket]], with a small REST surface for history and media.

```http
POST /v1/conversations/{id}/messages
{ "client_id": "c_88", "body": "on my way" }
```

```http
WS  /v1/stream
<- { "type": "message", "conv": "c_12", "seq": 4210, "body": "on my way" }
-> { "type": "ack", "conv": "c_12", "seq": 4210 }
```

The client sends a `client_id` so a retry after a dropped send is recognised and not stored twice. Every server frame carries the `seq`, so the client can order frames and drop a duplicate.

## High-level design


:::beginner[Like I'm new]
Chat looks like a messaging app, but the hard part is not the words, it is making sure a message arrives exactly once, in the right order, even when the recipient was offline for hours and the connection dropped in the middle of a send. The messages themselves are small; the guarantee is what takes care.

The way to hold it is one live connection per person and a number on every message. The number counts up within a conversation, so both sides agree on the order and can spot a message that arrived twice. When someone is offline, their messages are kept in a durable waiting line and handed over in order when they come back. The sender's copy is marked delivered only when the recipient's device confirms it, not when it is sent, so a message lost in flight is sent again rather than quietly dropped.

Reconnecting is where the care shows. A returning client says which numbered message it last saw, and the system sends everything after that, so nothing is missed and nothing is repeated. A group message is spread through a shared line so the sender does not have to wait for every member to receive it. Think of posting a letter with a delivery confirmation: you count it delivered only when the signature comes back, and if it never does, you send another. The one idea to carry: number every message, confirm on arrival, and replay the gap on reconnect.
:::
1. Each client holds one [[websocket]] to a connection gateway, which maps user to connection.
2. A message is assigned the next `seq` for its conversation and written to a durable store.
3. The gateway routes it to the recipient's live connection and waits for an `ack`.
4. If the recipient is offline, the message waits in the per-conversation backlog.
5. A group message is published to a [[message queue]] keyed by conversation, and a [[fan-out]] worker delivers it to each member's gateway.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The hard part is [[exactly-once]] across reconnects and regions, not the single send. Ack on delivery, never on send: the sender's copy is marked delivered only when the recipient's device confirms, so a drop mid-flight is retried rather than lost. The per-conversation `seq` is the ordering authority, and the client tracks the highest contiguous `seq` it has applied, buffering a later one and fetching the gap, so no message is skipped and a replay is idempotent. The messages go in a [[wide-column store]] partitioned by conversation and clustered by `seq`. Presence is never durable: it lives in memory and is rebuilt from the live connections.

## Check yourself

:::check[Why is delivery acked on receipt rather than on send?]
Acking on send marks a message delivered when it may still be lost in flight. Acking when the recipient's device confirms makes a mid-flight drop a retry rather than a loss, and the per-conversation sequence number gives the ordering and makes a replay idempotent.
:::
