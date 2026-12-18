---
tier: working
domain: distributed systems
related: [two-phase commit, event sourcing, outbox, idempotent]
last_reviewed: 2026-12-18
---

A long transaction split into local steps, each with a compensating action, so a failure is undone by reversing the steps already done.

## In plain terms

:::plain[In plain terms]
A [[saga]] handles a long business process that spans several services, where a single database transaction is impossible. It breaks the work into local steps, each committing in its own service. If a later step fails, the saga runs compensating actions to undo the steps already done: a refund cancelling a charge, a release cancelling a reservation. The process ends either completed or rolled back, with no one giant transaction.
:::

## A concrete example

A booking saga reserves a hotel, charges the card, then books the flight. If the flight booking fails, the saga compensates: refund the card, then release the hotel. Each compensating action is idempotent, so a retried refund does not refund twice. The system is consistent in the end rather than at every instant, and each step is a normal local transaction a database can guarantee.

## Where you meet it

You meet sagas in microservice architectures and in workflow tools such as Temporal, Camunda and AWS Step Functions. Payment systems, travel booking and order fulfillment are the classic cases. Orchestration runs the steps from a central coordinator; choreography lets each service react to events, and both are called sagas.

## Related terms

- [[two-phase commit]]
- [[event sourcing]]
- [[outbox]]
- [[idempotent]]

## Used in

- [Design a digital wallet](/design/digital-wallet)
- [Design a hotel booking system](/design/hotel-booking)
- [Design a payment system](/design/payment-system)
- [Sagas](/design/sagas)
