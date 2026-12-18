---
title: The auth service
last_reviewed: 2026-12-02
references:
  - OAuth 2.0 Authorization Framework, RFC 6749
  - JSON Web Token, RFC 7519, and the JWT best-current-practice RFC 8725
  - NIST SP 800-63B, Digital Identity Guidelines
---

Every request that reaches an app server has to answer one question before it does anything else: who is this, and are they allowed? The auth service answers it, and the design goal is that the answer is cheap, because it is on the critical path of every single call.

:::plain[In plain terms]
Auth is two jobs that people often blur. Authentication is proving who you are, usually once, when you log in. Authorization is what you are allowed to do, checked on every request. The first is a login flow; the second has to be fast, because it happens millions of times.
:::

## The job

- **Log in.** Verify a credential (password, a passkey, an external provider) and start a session.
- **Prove it later, cheaply.** Give the client a [[token]] the server can check without a database read.
- **Authorize.** Decide whether this identity may do this action to this resource.
- **Revoke.** End a session, and make it end everywhere, promptly.

## The API

```
POST /oauth/token        exchange credentials or a refresh token for an access token
GET  /.well-known/jwks   the public keys, so any service can verify a token
POST /logout             revoke the session
```

A signed [[jwt]] is the common answer for the cheap check. The token carries the user id, the tenant, and the expiry, signed by the auth service. Any server can verify the signature with the [[public key]] and read the claims with no call back to auth. That is the whole reason it is used: verification is local and a few microseconds of hashing.

## The data model

- **Sessions.** A refresh token and its state, in [[redis]], so logout and rotation are fast and a stolen token can be killed.
- **Users and credentials.** The password hash (never the password), and the second factor, in the main database.
- **Roles and permissions.** What the identity may do, usually as a small set of [[rbac|roles]] the token can carry, or looked up per resource when the rules are finer.

## Scaling and the hard part

The hard part is **revocation**. A stateless token is fast to check and slow to un-issue: once signed, it is valid until it expires. The fixes are short access-token lifetimes (minutes) with a refresh token that is checked and rotated, plus a small revocation list the servers consult for the rare revoked-but-unexpired case. The tension is the same one from module 44: a local check for speed, a shared state for correctness.

## Failure modes

- **A leaked token is a session.** Treat it like a password. Bind it to a device, keep it short-lived, and rotate the refresh token on every use.
- **Clock skew breaks expiry.** If two servers disagree on the time, a token can be valid on one and not another. Allow a small leeway and keep clocks in sync.
- **Authorization drift.** Permissions checked in one service and not another. Centralize the policy, or accept that you will have gaps.

## Where the time goes

Verification is a signature check and a claims read: microseconds, no network. The expensive parts are the login flow and the external provider round trip, which happen once. The design rule is to keep the per-request path local, and the whole job is to make the once-per-login parts safe without making the every-request part slow.
