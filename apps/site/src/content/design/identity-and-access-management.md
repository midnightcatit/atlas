---
title: How identity and access management works
last_reviewed: 2026-12-16
references:
  - Okta identity documentation, developer.okta.com
  - OpenID Connect specification, openid.net
  - Microsoft Entra ID documentation, learn.microsoft.com
---

[[Identity and access management]] is the one trusted source of who a user is and what they may do. It authenticates the user, issues a signed token, and every service checks that token instead of keeping its own user table.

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
