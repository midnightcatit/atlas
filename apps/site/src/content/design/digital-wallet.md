---
title: Design a digital wallet
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Stripe Documentation, "Idempotent requests", 2024
  - Chris Richardson, Microservices Patterns, Manning, 2018
  - Alex Xu, System Design Interview, Volume 2, 2022
---

A digital wallet holds balances and moves money between accounts and to banks. It is a payment system with a standing balance, so the design adds a question a plain payment does not have: what does a user's balance show right now, and how is it kept consistent with the ledger.

:::plain[In plain terms]
A wallet is an app balance, like the money on a prepaid card. You top it up, spend it, and send it to a friend. Every movement is recorded as an entry, and the balance you see is the sum of those entries. The system must never lose a movement or count one twice, or the balance is wrong.
:::

## Requirements

- Hold a balance per user per currency.
- Move money between wallets, and to and from a bank.
- Apply each movement exactly once.
- Show a balance consistent with the movement history.
- Reconcile against the bank, which settles on its own schedule.

Below the line: limits, fees, and currency conversion. Movements are frequent and small; the ledger is append-only. Correctness beats latency: a wrong balance is a real loss, so the design prefers a brief delay to a bad number.

## Core entities

- **Wallet:** a balance holder for one user and currency.
- **Ledger entry:** one side of a movement, append-only.
- **Transfer:** a group of entries that must balance.
- **Balance:** the derived sum of a wallet's entries, cached for reads.
- **Bank link:** the external account a top-up or withdrawal reaches.

## API

```http
POST /v1/transfers
Idempotency-Key: 4f1c9a2e-...
{ "from": "w_1", "to": "w_2", "amount": 500, "currency": "usd" }
```

```http
GET /v1/wallets/{id}/balance
{ "available": 1200, "currency": "usd" }
```

The transfer carries an [[idempotency key]]. The balance read returns the derived number, which is a cache of the ledger, not a separate truth.

## High-level design

1. A transfer arrives with an idempotency key.
2. The key is written with the outcome in the ledger transaction, under a unique constraint, so a repeat returns the stored result and two concurrent requests cannot both apply.
3. A balanced transaction is appended to the ledger, debiting one wallet and crediting the other.
4. The balance cache is updated from the same transaction; if that update is missed, the balance is rebuilt from the ledger on the next read.
5. A bank top-up or withdrawal runs as a [[saga]] with the bank, since it cannot be one transaction.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The ledger is the truth and the balance is a derived view. Every movement is a balanced pair of entries, appended, never edited, so a correction is a new entry. The balance is cached for fast reads and rebuilt from the ledger when it is in doubt, so a read is fast but never the only copy of the truth. Movements are [[exactly-once]] by an [[idempotency key]] stored with the outcome, so a retry after a timeout does not move money twice. The failure that bites is the bank: it settles on its own schedule and can reverse a transfer, so the wallet runs a [[saga]] with compensating entries and reconciles against the bank's statement.

## Check yourself

:::check[Why is the balance a derived view over the ledger rather than the stored truth?]
Every movement is a balanced pair of appended entries, so a correction is a new entry, not an edit. The balance is cached for speed and rebuilt from the ledger when in doubt, and an idempotency key stored with the outcome stops a retry moving money twice.
:::
