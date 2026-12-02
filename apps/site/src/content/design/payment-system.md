---
title: Design a payment system
last_reviewed: 2026-12-01
references:
  - Stripe Documentation, "Idempotent requests", 2024
  - Hector Garcia-Molina and Kenneth Salem, "Sagas", ACM SIGMOD, 1987
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Chris Richardson, Microservices Patterns, Manning, 2018
  - PCI Security Standards Council, PCI Data Security Standard
---

A payment system is where the cost of a bug is measured in money and in trust. The mechanics are ordinary: move a value from one account to another, record it, and tell the caller it happened. What makes it hard is that the network lies, the caller retries, and a duplicate charge is a real loss. The whole design is built around one question: when a request times out and the client sends it again, how does the system move the money once?

:::plain[In plain terms]
A payment is a request that says "take 20 dollars from this card and put it in this account". The request travels over a network that can lose the reply, so the caller does not know whether it worked and retries. If the system is careless, the retry charges the card twice. The fix is to give every payment request a unique name, called an idempotency key, and have the system remember the names it has already processed. A retry with the same name returns the first result instead of charging again. Around that, the money itself is tracked in a ledger where every movement is a pair of entries that sum to zero, so the books always balance.
:::

## Requirements

Functional:

- Charge a customer and credit a merchant account, as one movement of money.
- Record every movement in a ledger that can be audited.
- Let a client retry a request safely, without a second charge.
- Support refunds, which are movements in the other direction.
- Report the status of a payment, including in-flight, succeeded, and failed.
- Handle the case where the money leaves one account but the other side fails, so the system is never visibly half done.

Non-functional:

- Correctness over availability. It is better to refuse a payment than to apply it twice or lose it.
- Durability. A confirmed payment survives a crash, a power loss, and a region failure.
- Idempotency. A retry has the same effect as the first attempt.
- Auditability. Every state change is recorded, with the request that caused it.
- Security. Card data never touches the application servers in the clear, and the movement is authenticated.

Scale, as a worked example (all illustrative): 10 thousand payments per second at peak, a ledger that grows by hundreds of millions of entries a day, and a retention requirement measured in years for the audit trail. The rate is far below a metrics pipeline, which is why a payment system can afford strong consistency where a metrics pipeline cannot.

## The API

The charge is a `POST` with an idempotency key, and the key is not optional.

```http
POST /v1/payments
Idempotency-Key: 7c1e0f4a-2b9d-4a0e-9d3f-1a2b3c4d5e6f
Content-Type: application/json

{ "amount": 2000, "currency": "usd", "source": "card_88", "destination": "acct_merchant_1" }
```

```json
{
  "id": "pay_55231",
  "status": "succeeded",
  "amount": 2000,
  "currency": "usd",
  "created_at": "2026-12-01T09:14:02Z"
}
```

The `Idempotency-Key` is a value the client generates, unique per logical payment, and reused on every retry of that payment. The server stores it with the result. A retry with the same key returns the stored result rather than running the payment again. This is the same idea the HTTP module describes: `POST` is not idempotent, so the key is how you make it safe to retry.

Reading a payment is a `GET`:

```http
GET /v1/payments/pay_55231
```

A refund is a new payment with the refund fields, and it carries its own idempotency key. The key is per operation, not per payment, so a refund is a distinct logical request.

## The data model

The heart of the system is a double-entry ledger. Every movement of money is written as a set of entries that sum to zero, so the total is always conserved and the books can be checked by adding a column.

```
accounts:  account_id  kind  currency  created_at
           account_id primary key

entries:   entry_id  txn_id  account_id  amount  currency  created_at
           entry_id primary key
           index (txn_id)

transactions: txn_id  kind  status  created_at  idempotency_key
              txn_id primary key
              unique (idempotency_key)
```

A payment is one `transaction` with two `entries`: a debit of 2000 on the customer's account and a credit of 2000 on the merchant's. The entries are immutable once written, and a correction is a new transaction that reverses the old one, never an edit. That is what makes the ledger auditable: the history is append-only and nothing is rewritten.

```
idempotency:  key  request_hash  response  created_at  ttl
              key primary key
```

The idempotency table maps the client's key to the response it produced. It stores a hash of the request too, so a retry with the same key but a different body is rejected as a conflict rather than silently returning the wrong result. The key has a time to live, long enough to cover every retry, because the only retries come from a client that has not seen the response.

The store is a relational database, and this is the case where the relational model earns its place. The transaction and its entries are one atomic unit, and the database's [[transaction|transaction]] guarantee is exactly the primitive the ledger needs: either both entries commit or neither does. The unique constraint on `idempotency_key` is the second primitive: it lets the database, not the application, decide which of two concurrent retries wins.

## The high-level design

The flow has a synchronous core and an asynchronous tail.

:::figure[tls-handshake]

The synchronous path:

1. The request arrives over [[tls|TLS]], and the card data is tokenized so the application never holds the raw number.
2. The service opens a database transaction.
3. It inserts the idempotency key. If the key already exists, it rolls back and returns the stored response.
4. It writes the ledger transaction and its two entries, and updates the account balances.
5. It commits. The money has moved, atomically, in one database.
6. It writes an event into an [[outbox]] table, in the same transaction, recording that this payment must be propagated to the outside world.
7. It returns the result to the caller.

The asynchronous tail:

1. A relay reads the outbox table and publishes each event to the downstream systems: the card network, the merchant's settlement, the notification service.
2. It marks the outbox row as delivered once the downstream confirms.
3. A reconciliation job compares the ledger against the downstream systems and reports any movement that is on one side and not the other.

The outbox is the piece that makes the hand-off reliable. Writing the event in the same transaction as the ledger entries means the event cannot be lost if the process crashes after the commit, and it cannot be published if the transaction rolled back. The relay is at-least-once, so a downstream consumer sees an event possibly twice, and it is the consumer's job to be idempotent. This is the standard way to get a reliable hand-off without a [[two-phase commit]] across the database and the message system.

:::figure[raft-election]

## Scaling and the hard part

The hard part is exactly-once across services, and the answer is to stop trying to move money exactly once over the network and instead make every step idempotent so that at-least-once becomes exactly-once in effect.

The first idempotency is at the edge: the client's key and the unique constraint on it. Two retries race, the database lets one insert win, and the loser returns the winner's result. The key is what turns a retried `POST` into a no-op.

The second idempotency is between the payment service and its downstream. The outbox event carries the payment id, and the consumer deduplicates on it. A settlement system that receives the same payment event twice applies it once, because the payment id is the key of its own record. This is the same at-least-once plus dedup pattern, applied at each hop.

The cross-service case, where a payment spans several services and each has its own database, is where a [[saga]] replaces the single transaction. A saga is a sequence of local transactions, each with a compensating action that undoes it if a later step fails. A charge that must be reversed is a compensating refund, not a rollback of the original commit, because the original commit is durable and the money really did move. The saga is more code and it fails in ways that are visible in the data, which is the price of not holding a distributed lock across services.

The reason a payment system can use a single database transaction for the core movement, while a feed cannot, is the scale. Ten thousand payments a second fits one strong primary, and the correctness it buys is worth the ceiling. When the volume outgrows one primary, the ledger is partitioned by account, and a movement between two accounts on different shards becomes the cross-service case that needs the saga.

## Failure modes

- **A timeout on a successful charge.** The client retries with the same key and receives the stored result. No double charge. This is the failure the whole design exists for.
- **A crash between the ledger commit and the event publish.** The outbox row is already committed with the entries, so the relay picks it up on restart. Nothing is lost.
- **A duplicate downstream event.** The consumer deduplicates on the payment id, so the second copy is a no-op.
- **A partial failure in a saga.** A later step fails and the compensating action runs, so the money returns to where it started. The compensation itself can fail, which is why the saga is retried and the reconciliation job is the backstop.
- **A ledger that does not balance.** The sum of entries for a transaction must be zero, and a check that runs over the ledger catches a bug before it becomes a loss. A movement that does not balance is an incident.
- **A region failure.** The ledger is replicated, and a [[quorum]] of replicas holds the committed data, so a region loss does not lose a confirmed payment. The failover is a leader election, and the new leader refuses writes it cannot confirm.
- **Reconciliation drift.** The ledger and a downstream system disagree about a movement. The job reports the difference, and a human resolves it. Drift is a bug, and the job is how it is found rather than assumed away.

## Trade-offs

The first trade is correctness against availability. A payment system chooses to refuse a request rather than apply it twice, so during a partition or a store outage it is unavailable rather than wrong. This is the opposite of the rate limiter, which fails open, and the difference is the cost of the failure: a refused payment is a retry, and a double charge is a loss.

The second trade is a single transaction against a distributed one. The core movement stays in one database, where a normal transaction gives atomicity for free. Crossing services is done with a saga and an outbox rather than a two-phase commit, because two-phase commit leaves the system stuck when the coordinator dies, and a stuck payment system is worse than a saga that occasionally needs a human.

The third trade is synchronous against asynchronous. The caller gets the core result synchronously, because they need to know whether the money moved. The downstream propagation is asynchronous, because the card network and settlement are slow and the caller should not wait for them. The outbox is what keeps the two in step.

## Where this leads

The payment system is module 38, Distributed systems, for the idempotent request, the outbox hand-off, the saga, and the quorum that survives a region failure; and module 39, Security and cryptography, for the TLS that protects the request, the tokenization that keeps the card number off the application servers, and the authentication that proves who asked for the movement.
