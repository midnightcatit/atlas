---
title: DNS, TCP, and TLS
last_reviewed: 2026-12-18
references:
  - W. Richard Stevens, TCP/IP Illustrated, Volume 1
  - Ilya Grigorik, High Performance Browser Networking
  - RFC 1035 (DNS), RFC 9293 (TCP), RFC 8446 (TLS 1.3)
---

Before the server can see the click, the browser has to find it, reach it, and agree on a private channel. That is three jobs, and each one can cost a round trip before the request body moves.

:::plain[In plain terms]
The browser knows the name of the server, not its address. It asks a directory service for the address, opens a connection to that address, and agrees on encryption. Only then does it send the click.
:::

## DNS: the name becomes an address

The URL names a host, and the network routes by address. The browser asks a resolver to turn the name into an address, and the resolver may ask a chain of other servers before it has an answer. The answer is cached for a while, so the first lookup is the slow one and later requests to the same host skip it.

For the click, DNS is usually cold once per browser session, not once per click. When it is cold, it is the first wait the click meets, and it happens before any connection exists.

## TCP: the address becomes a connection

A [[TCP]] connection starts with a handshake. The client sends a segment, the server answers, and the client acknowledges. That is one full round trip before the first byte of the request can be delivered, and the server has not run any application code yet.

The handshake is not wasted. It agrees on sequence numbers, checks that both sides can send and receive, and sets up the state the reliable stream needs. But it is a round trip, so a page that opens a new connection for every request pays it every time. Connection reuse removes it for every request after the first.

## TLS: the connection becomes private

[[TLS]] runs on top of the connection and adds its own handshake. The two sides agree on keys, the client checks the server's certificate, and from then on the bytes are encrypted. In TLS 1.3 the handshake can complete in one round trip, and it can overlap with the TCP handshake in some designs, but it is still not free.

The certificate check is the part that makes the click's destination trustworthy. It binds the name to a key, and the browser refuses the connection if the certificate does not match. That check is why TLS is both a privacy layer and an authentication layer for the server.

## What arrives at the server

What arrives is not the click and not the event. It is a stream of encrypted bytes on a connection, with a request inside it. The server's kernel terminates the connection, the TLS library decrypts it, and the [[HTTP]] layer parses the method, path, headers, and body. Only then does the application see the click's request.

By this point the click has crossed the network but has not run a line of service code. The next station is the process that receives the request and the kernel call that hands it over.
