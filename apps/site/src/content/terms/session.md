---
tier: working
domain: networking
kind: concept
related: [tcp, heartbeat, socket, sequence number]
last_reviewed: 2026-12-18
---

A connection between two parties with its own state, such as a FIX session with sequence numbers.

## In plain terms

:::plain[In plain terms]
A session is a conversation between two parties that has its own state, kept across many messages. It remembers things the individual messages do not carry: who is on the other end, what has already been sent and received, and where the conversation stands. A connection can drop and a session can survive, because the state lives above the transport.
:::

## A concrete example

A FIX session between a trading firm and an exchange has a [[sequence number]] in each direction. If the network drops, both sides reconnect and resend from the last sequence number exchanged, so no order is lost or repeated. A login message opens the session and a logout closes it. A plain [[TCP]] connection has no memory of what was sent before it broke.

## Where you meet it

You meet sessions in FIX, in web sessions kept in a cookie and a server-side store, in SSH and [[TLS]] where a session can be resumed, and in phone networks. A [[load balancer]] that sends every request of a session to the same server is doing session affinity.

## Related terms

- [[tcp]]
- [[heartbeat]]
- [[socket]]
- [[sequence number]]

## Used in

- [The runtime underneath](/runtime/tfrt-underneath)
