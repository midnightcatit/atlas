---
tier: working
domain: web
kind: protocol
platform: WebSocket
related: [http, quic, head-of-line blocking, tcp]
last_reviewed: 2026-12-18
---

A connection that stays open after an [[HTTP]] upgrade, so the client and server can push small frames to each other without a new request.

## In plain terms

:::plain[In plain terms]
A [[websocket|WebSocket]] is a connection that starts as an HTTP request and then changes into a two-way channel. Once open, either side can send a small message at any time without the other asking first. This is what lets a chat app show a new message the instant it arrives, instead of the browser asking "anything new?" every few seconds.
:::

## A concrete example

A chat app opens a WebSocket when the page loads. When someone sends a message, the server pushes a frame to every connected client in the room within milliseconds, with no polling. Each frame carries a couple of bytes of overhead plus the payload, against hundreds of bytes of headers for a fresh HTTP request. If the connection drops, the client reconnects and resyncs by fetching recent history.

## Where you meet it

You meet WebSockets in chat, collaborative editors, live dashboards and trading screens. Browser code creates them with the WebSocket API, and libraries such as Socket.IO add reconnection on top. Some systems choose server-sent events instead, which is one-way, or long polling as a fallback behind old proxies.

## Related terms

- [[http]]
- [[quic]]
- [[head-of-line blocking]]
- [[tcp]]

## Used in

- [Design a chat service](/design/chat)
- [Design a collaborative whiteboard](/design/collaborative-whiteboard)
- [Design collaborative editing](/design/collaborative-editing)
