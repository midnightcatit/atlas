---
title: The feed handler
last_reviewed: 2026-12-01
references:
  - Nasdaq ITCH and CME MDP protocol specifications
  - Kernel bypass and poll-mode drivers, in low-latency systems texts
---

The [[feed handler]] is the front of the trading path: it receives the exchange's market data, decodes each message, and applies it to a local copy of the order book. It runs on the same microsecond budget as everything else, so it is written to decode in place, never allocate, and never take a lock.

:::plain[In plain terms]
The exchange broadcasts every order and trade as a stream of messages. The feed handler reads that stream as fast as it arrives, turns each message back into a book update, and keeps a live copy of the book in memory. If it falls behind, the strategy is trading on stale prices, so it is built never to stall.
:::

## The data model

The handler maintains the **shadow book**: the same two-sided price-level structure the exchange has, rebuilt from the message stream. It also keeps the last [[sequence number]], so it can detect a gap and ask for a replay.

## The message path

1. A packet lands on the [[nic]], and a poll-mode driver reads it from a ring, with no kernel and no interrupt.
2. The handler parses the fixed-layout binary message in place, straight off the buffer.
3. It applies the change to the shadow book, updating the top of book in place.
4. On a new top of book, it hands the event to the strategy through a [[lock-free]] [[ring buffer]].

Every step is a few hundred nanoseconds, and the design goal is that the worst case is close to the average, because a tail spike is a missed trade.

## The protocol

Exchange feeds are binary and rigidly laid out, built to be parsed without allocation:

```
message header   length, type, sequence, timestamp
add order        id, side, price, size
cancel           id
trade            id, price, size
```

There is no JSON, no parsing of variable strings, and no branch the CPU cannot predict. The format is the protocol, and the spec is a document you read closely.

## Failure modes

- **A gap in sequence numbers.** The handler must detect it and recover (a snapshot plus a replay), or it trades on a book that is wrong.
- **A burst that outruns the reader.** If the handler stalls, the ring fills and the kernel drops packets; then it must detect the loss and recover.
- **A decode bug on a rare message type.** A single unhandled message can corrupt the book silently, which is why the shadow book is checked against the exchange's snapshot on a timer.

## Where the time goes

Receive, decode, and book update together are about one and a half microseconds in the journey. The dominant cost is the network card and the wire, not the parsing. The whole discipline, module 19 and module 23, exists to keep the handler off the kernel and off the allocator so this number stays flat.
