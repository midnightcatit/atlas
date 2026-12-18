---
tier: working
domain: security
kind: concept
related: [authorization, mfa, session, principal]
last_reviewed: 2026-12-18
---

Proving an identity, such as a password plus a code from a device, so the system knows who is making a request.

## In plain terms

:::plain[In plain terms]
Authentication answers "who are you", while authorization answers "what may you do". The system checks a secret the request carries, a password, a key, or a code, against what it stored for that account, and if they agree it accepts the identity. Authentication is the lock on the door; everything about permissions comes after it, once the system knows who is there.
:::

## A concrete example

A login sends a password, which the server never stores in plain form. Instead it stored a random [[salt]] and a slow hash of the password, and it re-hashes what arrived to compare. If the account also has [[mfa]] turned on, a wrong password fails at the first step and a correct one still waits for a six-digit code that expires after 30 seconds. Only when both match does the server mint a session token the client uses afterward.

## Where you meet it

You meet authentication at every login screen and behind the scenes in [[oauth]], single sign-on, and client certificates over [[tls]]. An API key or a signed token authenticates a service instead of a person. The common pattern is to authenticate once and then carry a short-lived token, so the password is not sent on every request and a leaked token expires on its own.

## Related terms

- [[authorization]]
- [[mfa]]
- [[session]]
- [[principal]]

## Used in

- [45 Security and cryptography](/software/security-and-cryptography)
- [54 Identity and secrets](/cloud/identity-and-secrets)
