---
tier: working
domain: security
kind: concept
related: [authentication, oauth, session, principal]
last_reviewed: 2026-12-18
---

Multi-factor authentication: proving identity with more than one kind of factor, such as a password plus a code from a device.

## In plain terms

:::plain[In plain terms]
Proving who you are with more than one kind of factor: something you know, like a password; something you have, like a phone or a key; or something you are, like a fingerprint. Any one of these can be stolen, but stealing two of different kinds at once is far harder. So the login asks for two, and a password alone is no longer enough to get in.
:::

## A concrete example

A login takes a password and then a six-digit code from an authenticator app, which the app regenerates every thirty seconds from a shared secret. Someone who has phished the password still cannot log in without the phone. A code sent by text message is a weaker second factor, because a phone number can be taken over by moving the SIM, which is why hardware keys and app-based codes are preferred where the stakes are high.

## Where you meet it

You meet [[mfa|MFA]] on the login page of banks, cloud consoles and email accounts, usually as a prompt for a code or a tap on a hardware key. It is the second lock behind the password, and it turns a stolen password from a full breach into a dead end. The strongest forms use a security key that cannot be phished at all, and the guidance everywhere is to turn a second factor on for anything that holds data worth protecting.

## Related terms

- [[authentication]]
- [[oauth]]
- [[session]]
- [[principal]]

## Used in

- [45 Security and cryptography](/software/security-and-cryptography)
- [54 Identity and secrets](/cloud/identity-and-secrets)
