---
title: Idempotency
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Stripe, "Idempotent requests", stripe.com/docs/api/idempotent_requests
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017, chapter 11
  - IETF, RFC 9110, HTTP Semantics, 2022
---

An idempotent operation leaves the same state however many times it runs, even when the response differs: a second delete can report that the resource is already gone and still leave the store unchanged. Retries are normal, because a network timeout leaves the outcome unknown, and without [[idempotency]] every retry risks doing the work twice.

:::plain[In plain terms]
In plain terms, an [[idempotent]] operation leaves the same state however many times it runs, so a retry after an unknown outcome is safe.
:::

## Requirements

- Make a repeated request leave the same state as a single one.
- Survive a retry after a timeout, when the client does not know what happened.
- Keep the guarantee under concurrency, so two retries cannot both run.

## Core entities

- **[[Idempotency key]]:** the caller's id for one logical request.
- **Stored result:** the outcome kept against that key.
- **Unique constraint:** what stops a second write with the same key.

## High-level design

The caller sends a key with the request. The server looks the key up: if it has seen it, it returns the stored result; if not, it runs the work and stores the key with the result, both in the same transaction.

The store enforces the key with a unique constraint, so the second write is rejected by the database, not by application logic that can race.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The naive check is "does it exist, then insert", and two retries both pass the check before either inserts, so both run. The fix is to let the unique constraint decide: insert the key first, and if it conflicts, return the stored result.

Keep the stored key long enough to outlive any retry window, and scope it to the caller, so one client's key cannot collide with another's.

## Check yourself

:::check[Why is the check-then-insert idempotency pattern wrong?]
Two retries both pass the existence check before either inserts, so both run. The unique constraint must decide: insert the key first, and on a conflict return the stored result, scoped to the caller and kept longer than any retry window.
:::
