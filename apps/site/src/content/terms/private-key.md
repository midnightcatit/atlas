---
tier: working
domain: security
kind: concept
related: [public key, asymmetric encryption, digital signature, certificate]
last_reviewed: 2026-12-18
---

The secret half of a key pair, used to decrypt or to sign. Whoever holds it acts as that identity.

## In plain terms

:::plain[In plain terms]
In public-key cryptography a key pair has two halves. The [[private key|private key]] is the half kept secret, and its owner uses it to decrypt messages meant for them or to sign data so others can check it came from them. Because only the holder can produce a signature that the matching [[public key]] accepts, the private key is the identity: losing it means losing that identity.
:::

## A concrete example

A web server holds a private key and hands out the matching public key inside its certificate. When a browser connects, they run a handshake and the server proves it owns the private key by signing part of the handshake. Anyone can check the signature with the public key, but only the server could have made it. If that private key is stolen, an attacker can impersonate the server until the certificate is replaced.

## Where you meet it

You meet private keys in the files a server keeps, such as a .pem file or a key store behind a certificate, in SSH identity files, and in code signing. Cloud secret stores and hardware security modules exist largely to keep them from being copied, and best practice keeps a private key in hardware or a managed store rather than on a disk.

## Related terms

- [[public key]]
- [[asymmetric encryption]]
- [[digital signature]]
- [[certificate]]

## Used in

- [Security and cryptography](/software/security-and-cryptography)
