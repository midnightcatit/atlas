---
tier: working
domain: security
kind: protocol
platform: TLS
related: [certificate, public key, forward secrecy, mtls]
references:
  - RFC 8446, The Transport Layer Security (TLS) Protocol Version 1.3
last_reviewed: 2026-12-18
---

Transport Layer Security: the handshake and encryption that turn a plain connection into a private one.

## In plain terms

:::plain[In plain terms]
[[TLS]] is the protocol that makes a network connection private and verifiable. It starts with a handshake where the two sides agree on algorithms, the server proves its identity with a certificate, and they derive a shared session key. After that, the data is encrypted and tamper checked. In a browser this is the padlock and the https in the address bar.
:::

## A concrete example

A browser connects to a server. In the handshake they agree on TLS 1.3, the server sends its certificate, and the browser checks it against a trusted authority. They use a key exchange such as X25519 to derive a shared secret, and from then on each record is encrypted with [[aes|AES]] or ChaCha20. The handshake adds about one round trip, roughly 50 milliseconds across an ocean, and TLS 1.3 removed an older extra trip.

## Where you meet it

You meet TLS in every https connection, in VPNs, in email, and in service-to-service calls inside a data center where it is often mutual, with both sides showing certificates. The openssl tool lets you inspect a handshake, and a browser's security panel shows the version and cipher negotiated.

## Related terms

- [[certificate]]
- [[public key]]
- [[forward secrecy]]
- [[mtls]]

## Used in

- [B2B SaaS: a click in a web app: App server](/journeys/saas/app-server)
- [B2B SaaS: a click in a web app: Load balancer](/journeys/saas/load-balancer)
- [Security and cryptography](/software/security-and-cryptography)
- [Cloud networking](/cloud/cloud-networking)
