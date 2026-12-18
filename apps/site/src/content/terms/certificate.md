---
tier: working
domain: security
kind: concept
related: [certificate authority, public key, tls, digital signature]
last_reviewed: 2026-12-18
---

A signed statement that a [[public key]] belongs to a name, issued by a [[certificate authority]] the client trusts.

## In plain terms

:::plain[In plain terms]
A certificate is a file that ties a name, such as example.com, to a key, and carries the signature of someone the client already trusts. When your browser connects, it checks that signature against its list of trusted authorities, then uses the key to set up an encrypted session. That is how the name is proven to belong to the key on the other end, rather than merely claimed.
:::

## A concrete example

A web server presents a leaf certificate for example.com, issued by Let's Encrypt and valid for 90 days. It is signed by an intermediate authority, which in turn chains up to a root in the browser's trust store. The browser verifies the whole chain, checks that the name matches, and confirms the certificate has not expired. If any check fails, the connection is refused with a warning rather than quietly trusted.

## Where you meet it

You meet certificates behind every padlock in a browser, in the padlock itself, and in the plumbing of [[tls]], email, and code signing. Servers use them so clients can verify who they are; clients can present them too, for mutual authentication. The whole system rests on a small set of trusted roots and on the [[certificate authority|authorities]] that sign below them, one link at a time down to the site you are visiting.

## Related terms

- [[certificate authority]]
- [[public key]]
- [[tls]]
- [[digital signature]]

## Used in

- [45 Security and cryptography](/software/security-and-cryptography)
