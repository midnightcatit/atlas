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

Every movement has two sides, so the ledger is double-entry and always balances; a correction is a new compensating entry, never an edit. The state change and the event go in one local transaction through the outbox, so neither is lost when the process dies between them. External calls to the bank are wrapped in a [[saga]] with compensating steps, because a payment that spans two institutions cannot be one atomic transaction. The failure that bites is the timeout on a charge that actually succeeded: without the idempotency key, the retry double-charges, which is why the key and the ledger are the two things never to get wrong.

## Check yourself

:::check[Why is the ledger double-entry and appended, never edited?]
Every movement has two sides, so the ledger always balances, and a correction is a new compensating entry. The state change and the event go in one transaction through the outbox, and an external charge carries an idempotency key or it double-charges.
:::
