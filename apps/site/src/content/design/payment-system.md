---
title: Design a payment system
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Stripe Documentation, "Idempotent requests", 2024
  - Hector Garcia-Molina and Kenneth Salem, "Sagas", ACM SIGMOD, 1987
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Chris Richardson, Microservices Patterns, Manning, 2018
  - PCI Security Standards Council, PCI Data Security Standard
---

A payment system is where a bug is measured in money and trust. The mechanics are ordinary: move a value from one account to another, record it, and tell the caller it happened. What makes it hard is that the network lies, the caller retries, and a duplicate charge is a real loss.

:::hurry[In a hurry]
A payment system is where a bug is measured in money and trust. The mechanics are ordinary: move a value from one account to another, record it, and tell the caller it happened. What makes it hard is that the network lies, the caller retries, and a duplicate charge is a real loss. The design rests on two things. Every request carries an [[idempotency key]], stored with its outcome, so a repeated request returns the stored result instead of moving money again. And every movement has two sides, so the ledger is double-entry and always balances, with a correction written as a new compensating entry rather than an edit. The state change and the event are written in one local transaction through the [[outbox]], so neither is lost when the process dies between them. A charge that spans two institutions cannot be one atomic transaction, so external calls are wrapped in a [[saga]] with compensating steps. The failure that bites is the timeout on a charge that actually succeeded: without the key, the retry double-charges.
:::

:::plain[In plain terms]
Moving money between two accounts is easy until the network fails in the middle and you cannot tell whether the transfer happened. A retry could charge twice. The design gives every request a unique key, records money as balanced entries in a ledger that is never edited, and treats every retry as normal.
:::

## Requirements

- Move a value from one account to another and record it durably.
- Apply each movement exactly once, even across retries and crashes.
- Keep a ledger that always balances, and never edit history, only append corrections.
- Return a clear, final status to the caller: succeeded, failed, or pending.
- Reconcile against the outside world, because the bank's view can differ from yours.

Below the line: multi-currency, refunds, and dispute handling. The numbers are small; the correctness is not. Availability matters, but a wrong balance is worse than a brief outage.

## Core entities

- **Account:** a balance holder, one row per account per currency.
- **Ledger entry:** one side of a movement, `(account, amount, direction)`, append-only.
- **Transaction:** a group of entries that must balance, the unit of atomicity.
- **[[Idempotency key]]:** the caller's unique id for a request, stored with the outcome.
- **[[Outbox]] event:** the state change and the event to publish, written in one local transaction.

## API

```http
POST /v1/payments
Idempotency-Key: 4f1c9a2e-...
{ "from": "acct_1", "to": "acct_2", "amount": 2500, "currency": "usd" }
```

```http
HTTP/1.1 201 Created
{ "id": "pay_91", "status": "succeeded" }
```

The `Idempotency-Key` header is the whole contract. A repeated request with the same key returns the stored outcome instead of moving money again. Status is `succeeded`, `failed`, or `pending`, and a `pending` result is polled, never assumed.

## High-level design

1. The client sends a payment with an idempotency key.
2. The service checks the key store; if seen, it returns the stored result.
3. It writes a double-entry transaction to the ledger, debiting one account and crediting the other.
4. In the same local transaction it writes an outbox event.
5. A relay publishes the outbox event to a [[message queue]]; downstream systems react from the event, never from a second write.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of two people who owe each other money, and a careful clerk who writes every movement in a book that is never rubbed out. When money moves, the clerk writes two lines: one taking it from an account and one adding it to another. The two lines always match, so the book is always square. If a mistake is found, the clerk does not erase the old lines; they add a new pair that cancels the error. That is a payment ledger.

The first hard idea is the retry. The network can fail in a way that hides the truth: you send a charge, you hear nothing back, and you cannot tell whether it happened. Send it again and you might charge twice, which is a real loss. So every request carries a unique tag, an idempotency key, and the clerk keeps the tag with the result. A second request with the same tag gets the saved answer, and no money moves again.

The second hard idea is the event. Besides moving the money, the system has to tell other services that it happened. If it moves the money and then dies before announcing it, the announcement is lost. So the money movement and the announcement are written together in one local step, and a relay sends the announcement afterward. Either both are written or neither is.

The third idea is what happens when a charge leaves the building, to a bank you do not control. You cannot make that one big transaction, so you break it into steps and write a matching undo step for each, so a failure partway can be unwound. The one idea: tag every request so a retry is harmless, keep a ledger that only ever gains lines, and write the money and the news together.
:::

Every movement has two sides, so the ledger is double-entry and always balances; a correction is a new compensating entry, never an edit. The state change and the event go in one local transaction through the outbox, so neither is lost when the process dies between them. External calls to the bank are wrapped in a [[saga]] with compensating steps, because a payment that spans two institutions cannot be one atomic transaction. The failure that bites is the timeout on a charge that actually succeeded: without the idempotency key, the retry double-charges, which is why the key and the ledger are the two things never to get wrong.

## Check yourself

:::check[Why is the ledger double-entry and appended, never edited?]
Every movement has two sides, so the ledger always balances, and a correction is a new compensating entry. The state change and the event go in one transaction through the outbox, and an external charge carries an idempotency key or it double-charges.
:::
