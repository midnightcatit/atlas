---
tier: working
domain: security
related: [oauth, hmac, digital signature, session]
last_reviewed: 2026-12-18
---

A JSON Web Token: a signed, often readable token carrying claims, which the holder presents as proof of a prior login. Signed, not secret.

## In plain terms

:::plain[In plain terms]
A JSON Web Token is a signed token that carries a few claims about the holder, such as who they are and when it expires, and is presented as proof of a prior login. It is signed, not secret. Anyone can read the fields inside, because they are just encoded text, but only the issuer can produce a signature that verifies, so a server can trust the token without storing sessions.
:::

## A concrete example

A token has three parts separated by dots: a header naming the algorithm, a payload of claims, and a signature over the first two. The payload might hold a subject, a "sub" of user 42, and an expiry "exp" an hour out. The issuer signs with [[hmac|HMAC]] using a shared secret, or with a [[private key]] and an asymmetric scheme. A server checks the signature and the expiry on each request, and trusts the claims if both hold.

## Where you meet it

You meet tokens like this in web authentication, single sign-on, and [[oauth|OAuth]] flows, where a service proves a prior login by presenting a token rather than a password on every call. They are convenient because the server keeps no session state, only the key needed to verify, which suits a fleet of servers behind a [[load balancer]]. The usual cautions apply: keep the lifetime short, treat the token as readable, and never put a secret in a payload anybody can decode.

## Related terms

- [[oauth]]
- [[hmac]]
- [[digital signature]]
- [[session]]

## Used in

- [B2B SaaS: a click in a web app: Auth service](/journeys/saas/auth-service)
- [45 Security and cryptography](/software/security-and-cryptography)
- [46 Web, APIs, and protocols](/software/web-and-apis)
