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

:::hurry[In a hurry]
An idempotent operation gives the same result however many times it runs, so a retry after an unknown outcome is safe. A network timeout leaves the caller certain only that it does not know the outcome, so retrying is normal rather than exceptional, and without idempotency every retry risks doing the work twice. The usual tool is a key the caller sends with the request: the server records the key and its result, and a repeat with the same key returns the stored result instead of running again. The hard part is enforcing the key atomically. A check-then-insert lets two retries both pass the check, so the guarantee has to come from a unique constraint that makes the second write fail, not from a race-prone read. The key must also outlive any retry window and be scoped to the caller, or a late retry or another client's request can collide with it.
:::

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


:::beginner[Like I'm new]
Some operations are safe to repeat and some are not. Asking for a page is safe to repeat; charging a card is not, because doing it twice takes the money twice. An operation is idempotent when repeating it has the same effect as doing it once, and the trick is to make the dangerous ones behave that way.

It matters because of a common situation. A request is sent, the answer is lost on the way back, and the sender has no idea whether the work was done. It has to try again, but it cannot tell whether the second try is a repeat or a new request. The fix is a name the caller makes up for the request and sends along. The server remembers each name it has seen and the result it produced, so a request that arrives with a name it already knows is answered from the record instead of being done again.

There is a trap in how the server checks. If it looks to see whether the name exists and then writes it, two copies arriving at the same moment can both pass the check and both run. So the name has to be protected by a rule that makes the second write fail outright, which is what a unique index does. Think of a cloakroom ticket: the same ticket is not given out twice, and the attendant checks the ticket against the coat already there. The one idea to carry: give each request a name, remember the result, and enforce the name so two copies cannot both run.
:::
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

:::quiz[Where should the idempotency decision be made?]
+ In the store, with a unique constraint on the key, so a duplicate insert is refused and the stored result returned
- In the client, by not retrying
- In the application, by checking for the key before inserting
! A check before the insert races with a concurrent retry. The unique constraint in the store is the one place that decides.
:::
