---
title: How identity and access management works
last_reviewed: 2026-12-16
references:
  - Okta identity documentation, developer.okta.com
  - OpenID Connect specification, openid.net
  - Microsoft Entra ID documentation, learn.microsoft.com
---

[[Identity and access management]] is the one trusted source of who a user is and what they may do. It authenticates the user, issues a signed token, and every service checks that token instead of keeping its own user table.

:::hurry[In a hurry]
Identity and access management is the one trusted source of who a user is and what they may do. It authenticates the user, often through a federated login such as OAuth2 or OIDC so one provider holds the password, and issues a signed token with claims and a short expiry. Every service then verifies that token instead of keeping its own user table, so no service stores users and no call trusts the client. Authentication and authorization are separate: proving who someone is and deciding what they may do are different questions, so the check is made at the resource. The failure that bites is a token that cannot be revoked: a long-lived [[JWT]] is valid until it expires, so a stolen token keeps working after the account is locked, which is why the access token is kept short and the refresh path is guarded. The trade-off is that revocation is approximated by a short lifetime, not exact.
:::

:::plain[In plain terms]
Identity and access management is the login system for a whole product. It checks who you are, hands you a token, and each service trusts that token instead of checking your password itself.
:::

## Requirements

### Above the line

- Prove who a user is.
- Issue a token every service can verify.
- Decide what that identity may do.

### Below the line

- Federate the login to one provider.
- Keep the access token short-lived.
- Make the refresh path safe.

## Core entities

- **[[Identity provider]]:** the service that authenticates.
- **Access token:** a short-lived, signed proof of identity.
- **Refresh token:** a longer-lived credential to get a new access token.
- **Claim:** a fact in the token, such as the user id or a role.
- **Policy:** the rule that maps an identity to permissions.

## API

The user signs in once, and services verify the token on each call.

```text
POST /oauth/token    -> { access_token, refresh_token }
GET  /profile
Authorization: Bearer <access_token>
```

## High-level design


:::beginner[Like I'm new]
Identity and access management is the part of a system that answers two questions: who is this person, and what are they allowed to do. It is the single place everyone trusts for the answer, so no other part has to keep its own list of users.

The first question is about proving who someone is, and it is often handed to a login provider, so the password lives in one place. When the person is verified, the provider gives back a signed token, a small note that says who they are and when it expires, along with a longer-lived ticket to get a fresh token later. Every service the person talks to checks that signed note rather than asking for a password or looking up a user table. The second question is separate: the system also decides what that verified person may do, and that check is made where the resource is, not only at the door.

The weak spot is taking access away. A signed note is valid until it expires, and the system cannot reach out and cancel it, so if it is stolen it keeps working until its time runs out. The way around this is to make the note short-lived and guard the ticket used to renew it. Think of a building pass stamped with a date: the desk checks the stamp at every door, but a stolen pass works until the date passes. The one idea to carry: one trusted source, a short-lived signed token checked everywhere, and a guarded way to renew it.
:::
1. The user signs in to the identity provider.
2. The provider authenticates and issues a signed token.
3. The user calls a service with the token.
4. The service verifies the signature and reads the claims.
5. A policy at the resource decides what the identity may do.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The signed, short-lived token is the design: the provider holds the password and the policy, and a service verifies a signature instead of trusting the caller or storing users itself. Authentication and authorization are separate, and authorization is checked at the resource, never only at the door. The parts that bite are revocation and policy drift: a [[JWT]] is valid until it expires, so keep it short and guard the refresh path, verify the signature and the audience on every hop, and keep the policy in one place, or two services will disagree about what a role means.

## Check yourself

:::check[Why is authorization checked at the resource and not only at the door?]
The provider issues a signed and short-lived token, but a valid token says who, not what they may do here. Policy lives in one place and is checked at the resource, or two services disagree about what a role means.
:::
