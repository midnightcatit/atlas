---
title: How a secret manager works
last_reviewed: 2026-12-16
references:
  - HashiCorp Vault documentation, developer.hashicorp.com/vault
  - AWS Secrets Manager documentation, docs.aws.amazon.com
  - Google Cloud Secret Manager documentation, cloud.google.com/secret-manager/docs
---

A [[secret manager]] keeps passwords, API keys, and certificates out of code and config files. The application asks for the secret at runtime, the manager authenticates the caller, returns it, and records who read it.

:::plain[In plain terms]
A secret manager is a safe for passwords and keys. Programs ask for the secret when they start, instead of having it written into the code, and every read is written down.
:::

## Requirements

### Above the line

- Keep secrets out of code and config.
- Return a secret only to an allowed caller.
- Record every read.

### Below the line

- Encrypt at rest with a separate key.
- Rotate a secret without downtime.
- Issue short-lived credentials.

## Core entities

- **Secret:** a password, key, or token, with versions.
- **Master key:** the key that seals the secrets, from a KMS.
- **Caller identity:** the role or workload that may read.
- **Rotation:** replacing a secret on a schedule.
- **Audit log:** the record of every read.

## API

The caller authenticates with its own identity and asks for a secret by name.

```text
vault.read("db/creds/app")  -> { username, password, lease: 1h }
vault.renew(lease)
```

## High-level design

1. The application authenticates to the manager with its identity.
2. The manager checks the policy for that identity.
3. It decrypts the secret using the master key from the KMS.
4. It returns the secret and records the read in the audit log.
5. A rotation writes a new version and keeps the old, briefly.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The separate key is the design: the secrets are encrypted with a master key from a KMS or an HSM, so the store's own data is useless without it, and reads split into a policy check and a decrypt. Prefer short-lived, dynamically issued credentials, so a leaked one expires on its own. The parts that bite are the startup stampede, when every replica asks at once, and the rotation, which is a self-inflicted outage if the old secret is retired before every caller has the new one. Allow two valid versions during the overlap, and never let a secret reach a log.

## Check yourself

:::check[Why allow two valid versions of a secret during rotation?]
Retiring the old secret before every caller has the new one is a self-inflicted outage. An overlap keeps both valid until the switch is complete, short-lived credentials let a leaked one expire on its own, and a secret never reaches a log.
:::
