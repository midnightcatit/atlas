---
tier: working
domain: security
kind: concept
related: [private key, asymmetric encryption, digital signature, certificate]
last_reviewed: 2026-12-18
---

The half of a key pair that anyone may hold, used to encrypt to the owner or to verify their signature.

## In plain terms

:::plain[In plain terms]
A [[public key]] is the half of a key pair that is meant to be shared. Anyone can use it to encrypt a message that only the matching [[private key|private key]] can open, or to check a signature that only the private key could have made. Publishing a public key is safe, because it cannot be used to work out the private one. It is usually wrapped in a certificate that ties it to a name.
:::

## A concrete example

You connect to a website and its server sends a certificate holding its public key and the site's name. The browser checks that the certificate was signed by a trusted authority, then uses the public key in it to help agree a shared secret for the session. The public key is visible to everyone on the path; the security comes from the private half never leaving the server.

## Where you meet it

You meet public keys in [[TLS]] certificates, in SSH authorized_keys files, in GPG keyrings and in app and package signing. A [[certificate authority|certificate authority]]'s job is to vouch that a given public key belongs to a given name. Package managers and operating systems use these keys to prove an update really came from the vendor.

## Related terms

- [[private key]]
- [[asymmetric encryption]]
- [[digital signature]]
- [[certificate]]

## Used in

- [Security and cryptography](/software/security-and-cryptography)
