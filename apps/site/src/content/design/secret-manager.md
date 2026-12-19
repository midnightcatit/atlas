---
title: How a secret manager works
last_reviewed: 2026-12-16
references:
  - HashiCorp Vault documentation, developer.hashicorp.com/vault
  - AWS Secrets Manager documentation, docs.aws.amazon.com
  - Google Cloud Secret Manager documentation, cloud.google.com/secret-manager/docs
---

A [[secret manager]] keeps passwords, API keys, and certificates out of code and config files. The application asks for the secret at runtime, the manager authenticates the caller, returns it, and records who read it.

:::hurry[In a hurry]
A secret manager keeps passwords, API keys, and certificates out of code and config files. The application asks for the secret at runtime, the manager authenticates the caller, returns it, and records who read it. The separate key is the design: the secrets are encrypted with a master key from a key management service or a hardware module, so the store's own data is useless without it, and a read splits into a policy check and a decrypt. Prefer short-lived, dynamically issued credentials, so a leaked one expires on its own instead of working forever. The parts that bite are the startup stampede, when every replica asks for its secret at once, and the rotation, which is a self-inflicted outage if the old secret is retired before every caller has the new one. So the manager allows two valid versions during the overlap, and a secret is never allowed to reach a log.
:::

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

:::beginner[Like I'm new]
Think of a safe in an office that holds everyone's keys, and a rule that anyone taking a key must sign the book. No key is written on a sticky note on a monitor; when a program needs its key, it asks the safe, proves who it is, and the safe writes down that it handed the key over. That is a secret manager, and its job is to keep the keys out of the code and to know who took what.

The first idea is the second key, the one that locks the safe. The keys inside are themselves locked with a master key that lives elsewhere, so even someone who steals the whole safe gets nothing useful. Getting a key out is two steps: check whether this caller is allowed, and only then open the safe.

The second idea is keys that expire. A key copied off a machine is a disaster if it works forever. So the safe hands out keys that stop working after a while, and can be reissued on the spot, so a leak ages out on its own.

The third idea is the two ways this goes wrong in practice. When many machines restart together, they all ask the safe at the same moment, and the rush can swamp it. And when a key is replaced, the old one cannot be thrown away until everyone has the new one, or the machines still using the old key break in unison, an outage you caused yourself. So both versions are valid for a short window while the change spreads.

The last idea is silence. A key must never end up written into a log, because logs are copied and read widely. The one idea: lock the keys with a second key, hand out short-lived ones, keep two versions valid during a change, and never let a key reach a log.
:::

The separate key is the design: the secrets are encrypted with a master key from a KMS or an HSM, so the store's own data is useless without it, and reads split into a policy check and a decrypt. Prefer short-lived, dynamically issued credentials, so a leaked one expires on its own. The parts that bite are the startup stampede, when every replica asks at once, and the rotation, which is a self-inflicted outage if the old secret is retired before every caller has the new one. Allow two valid versions during the overlap, and never let a secret reach a log.

## Check yourself

:::check[Why allow two valid versions of a secret during rotation?]
Retiring the old secret before every caller has the new one is a self-inflicted outage. An overlap keeps both valid until the switch is complete, short-lived credentials let a leaked one expire on its own, and a secret never reaches a log.
:::
