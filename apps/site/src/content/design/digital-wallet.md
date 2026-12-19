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

:::hurry[In a hurry]
A digital wallet holds a balance per user and moves money between accounts and to banks. The ledger is the truth: every movement is a balanced pair of entries, appended and never edited, so a correction is a new entry, and the balance is a derived view, cached for reads and rebuilt from the ledger when it is in doubt. Each movement is made [[exactly-once]] by an [[idempotency key]] stored with its outcome, so a retry after a timeout does not move money twice. The hard part is the bank, which settles on its own schedule and can reverse a transfer after the fact, so a top-up or withdrawal runs as a [[saga]] with compensating entries and reconciles against the statement. The failure that bites is a reversal that arrives after settlement: without compensating entries the wallet balance drifts from the truth. The trade-off is that the balance is a cache, correct only because it can always be rebuilt.
:::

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


:::beginner[Like I'm new]
A digital wallet is where someone's money sits, and it does two jobs: keep a balance for each person, and move money between wallets or to a real bank account. The hard part is not adding and subtracting, it is being exactly right about money, every time, even when a request is retried or a bank changes its mind.

The way to hold it is a ledger, like a careful account book. Money never just appears or vanishes; every movement is written as a matched pair, one account going down and another going up by the same amount, and once written, a line is never edited. A correction is a new pair of lines that undoes the mistake. The balance someone sees is worked out from those lines and kept handy for quick reads, but the lines are the truth, so the balance can always be recomputed.

Two things make it safe. Every movement carries a unique tag, so if a request is retried the system can tell it has already done that one and not move the money twice. And moving money to a bank is not instant: the bank settles on its own schedule and can reverse a transfer, so the step is run as a chain of steps that can each be undone, and the wallet compares its records against the bank's statement to catch any drift. Think of a shop's till and its written ledger: the ledger is what you trust, and the drawer is checked against it. The one idea to carry: keep a written ledger as the truth, tag every movement, and expect the bank to change its mind.
:::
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
