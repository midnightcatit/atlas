---
title: Design a notification service
last_reviewed: 2026-12-14
references:
  - IETF, RFC 8030, Generic Event Delivery Using HTTP Push, 2016
  - Google, Firebase Cloud Messaging documentation, 2024
  - Apple, "Sending notification requests to APNs", Apple Developer Documentation, 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A notification service takes an event, such as a new message or a payment, and delivers it to the right people over the channels they use: app push, email, SMS, and an in-app note. The event is one; the recipients are millions; the channels are several, each owned by a different provider with its own rate limit and its own way of failing. The design has to fan one event out to many users, respect what each user wants to receive, and make sure the notifications a person did ask for are not quietly lost.

:::plain[In plain terms]
A notification is how an app taps a user on the shoulder: your ride has arrived, your card was charged, someone replied. One event in the product turns into messages to many people, over whichever channel each person prefers, and each channel is run by a company that has rules about how fast you may send and a habit of failing now and then. So the service is a fan-out: one event in, many deliveries out, spread over queues so that a slow or broken channel does not hold up the rest. The two promises it must keep are that a wanted notification eventually arrives and that a retry does not send it twice, which is the same at-least-once plus deduplication pattern used elsewhere.
:::

## Requirements

Functional:

- Accept a notification event and deliver it to the intended user or audience.
- Reach the user over push, email, SMS, and in-app, behind one interface.
- Respect user preferences, per channel and quiet hours.
- Retry a failed delivery without duplicating one that succeeded.
- Track the outcome per delivery: queued, sent, delivered, failed, and opened.
- Collapse a burst into one notification, so a chatty event does not spam.

Non-functional:

- Low and bounded latency for urgent notifications, within seconds.
- High throughput, millions of notifications a minute at peak.
- Reliability through at-least-once delivery plus deduplication, so nothing is lost and nothing is doubled.
- No silent drops. A delivery that cannot proceed is retried or reported.
- Backpressure. An outage at one provider must not stall the whole pipeline.

Scale, as a worked example (all illustrative): 1 billion registered users, an average of two devices each, so 2 billion push tokens, and a peak of 10 million notifications a minute. A single broadcast to every user is 2 billion provider calls, which no provider will accept at once, so the fan-out is spread over queues and paced against each provider's limit.

## The API

Two surfaces: one to send, one to register.

The send is a `POST` with an idempotency key, so a retry from the caller does not double-send.

```http
POST /v1/notifications
Idempotency-Key: 3f9a1c77-2b4e-4d0a-9c1e-7a8b9c0d1e2f
Content-Type: application/json

{ "user_id": "u_42", "template": "payment_received", "channels": ["push", "email"], "data": { "amount": "20.00" } }
```

```json
{ "id": "ntf_55231", "status": "queued", "channels": ["push", "email"] }
```

Devices register their push tokens, and the service prunes them when a provider says the token is dead:

```http
POST /v1/devices
Content-Type: application/json

{ "user_id": "u_42", "platform": "ios", "token": "a1b2c3..." }
```

The `Idempotency-Key` is the same idea the payment design uses: the send is not naturally idempotent, the key is what makes a retry safe.

## The data model

Five kinds of data, each with its own shape.

```
templates:     template_id -> { title, body, channel_variants }
preferences:   user_id -> { channel -> on/off, quiet_hours, locale }
devices:       user_id -> [ { platform, token, last_seen } ]
notifications: ntf_id  user_id  template  status  created_at  idempotency_key
deliveries:    (ntf_id, channel, device_token) -> status, provider_message_id, attempts
seen:          (user_id, dedup_key) -> ttl   short-lived, for collapse and dedup
```

The **notifications** table is the logical request, and **deliveries** is one row per channel per device, which is where the fan-out multiplies. A user with two devices and two channels is four delivery rows for one notification, and the status of each is tracked separately because a push can succeed while the email bounces.

The **devices** table is the token store, and it is the one that grows with users times devices. Push tokens are per-installation and change on reinstall, so the table is written often and read on every push, which is a cache candidate.

The **seen** table is short-lived. Its key is a dedup key such as the event id plus the user id, and its presence means a delivery already happened, so a retry or a duplicate event is a no-op. It is kept only long enough to cover every retry, which is the same bounded window the payment idempotency table uses.

## The high-level design

The pipeline is one intake, a resolver, and one queue per channel, so no channel can block another.

:::figure[queue-vs-log]

1. The event arrives at the API, which checks the idempotency key and the dedup key. A duplicate returns the earlier result and stops.
2. A resolver reads the user's preferences and quiet hours, drops the channels the user turned off, and honours quiet hours by deferring non-urgent channels.
3. It expands each surviving channel to the user's devices, turning one notification into one task per device per channel.
4. It publishes each task to the queue for its channel: a push queue, an email queue, an SMS queue, an in-app queue.
5. A worker per queue sends to that channel's provider, paced to the provider's rate limit, and records the result.
6. Delivery and open receipts flow back as events and update the status.

Each channel having its own queue and its own pool of workers is what isolates failures. An email provider that is slow fills the email queue, and the push pipeline never notices. The queue absorbs a burst and lets the workers drain it at the provider's pace, which is what makes a broadcast to a billion users survivable. The managed queue is module 47, Messaging and streaming.

:::figure[delivery-semantics]

## Scaling and the hard part

The hard part is the fan-out, and the second hard part is at-least-once delivery without duplicates.

**Fan-out.** One event can become billions of delivery tasks. The multiplier is users times devices times channels, and it is the number that shapes the system. The tasks are independent, so the design is a partitioned stream: partition the push queue by token or user so a user's tasks go in order, and scale workers by adding consumers. The queue is the buffer that turns a burst into a steady drain.

**Provider rate limits.** Each push provider (FCM, APNs) and each email and SMS provider accepts a limited rate per app or per account. The workers pace themselves to that limit rather than to their own capacity, because sending faster gets the caller blocked or the traffic shaped, which is worse than a queue. This is why the per-channel queue is not optional: the queue depth is the signal that the provider is the bottleneck.

**At-least-once plus dedup.** A worker that sends a push and crashes before it records the result will resend on retry, so a user can receive the same push twice. The dedup key is the guard: the worker records the key before or with the send, and a retry that finds the key is a no-op. The window is short because the only retries are near the original, and a provider that returns a stable message id lets the duplicates be collapsed at the receipt stage too.

**Preferences and quiet hours.** Preferences are read on every notification, so they are cached, and the cache is invalidated when a user changes them. Quiet hours need the user's timezone, which is stored or derived, and the resolver defers the channels that can wait. The one rule that must not bend is that a safety or account notification can override quiet hours, which is a policy the resolver encodes, not a preference.

**Collapse.** A chatty event, such as many likes in a minute, should become one notification. The seen table with a short window and a per-user counter collapses the burst into a summary, so the user sees "5 people liked your post" rather than five separate taps. Collapse is a product rule expressed as a dedup key and a counter.

## Failure modes

- **A provider outage.** The channel's queue backs up while its worker retries with backoff. The other channels keep flowing. If the outage runs long, the queue grows; past the queue's retention the tasks are dead-lettered rather than lost silently.
- **A dead token.** The provider returns an invalid-token response, and the device row is pruned. Without pruning, every send to that device wastes a call and pulls down the provider's opinion of the app.
- **A duplicate delivery.** A retry sends again, and the dedup key makes the second one a no-op, or the receipt stage collapses it. This is the same at-least-once plus dedup pattern as a payment, at a lower cost of failure.
- **A notification storm.** A bug or an event flood sends far more than intended. Rate limits per user and a global cap stop the flood, and the collapse rule turns a burst into one message.
- **The preference store is down.** The resolver cannot read preferences. The policy decides per class: a security alert proceeds, and marketing holds, so the failure degrades to the safe default rather than to spam.
- **A quiet-hours bug.** A timezone error sends an alert at 3 am. Quiet hours are computed from the stored timezone, and a rescue path lets a flagged urgent notification bypass them on purpose.
- **A poison task.** One task crashes every worker that picks it. It is retried a bounded number of times and then sent to a dead letter queue, so it never blocks the partition.

## Trade-offs

The first trade is at-least-once against exactly-once. Exactly-once delivery over a network that can drop an acknowledgement is not achievable, so the service gives at-least-once and makes the duplicate invisible with a dedup key. This is the standard shape and it is chosen knowingly: a rare duplicate is a smaller harm than a lost alert.

The second trade is one queue per channel against one shared queue. Per-channel queues isolate a provider failure and let each channel be paced to its own limit, and they mean more moving parts and a per-channel worker pool. A shared queue is simpler and lets one slow provider stall the others. The isolation is worth the parts.

The third trade is a persistent connection against a provider. A service could push directly over a [[websocket]] to a connected app and skip the provider, which is lower latency and only reaches users who are online. A provider (FCM, APNs) reaches a user who is offline by holding the message until the device wakes, which is what makes mobile push work at all. The provider is the dependency, so the design treats it as an untrusted, rate-limited, failure-prone external system.

The alternative I did not pick is to send synchronously inside the product request. The event handler calls the provider directly and waits. It is simple and it couples the product's latency and availability to a provider you do not control, so a slow provider slows every checkout, and a down provider fails it. Decoupling with a queue is the thing that lets the product and the notifications fail independently.

## Where this leads

The notification service is module 38, Distributed systems, for the idempotent send and the fan-out that turns one event into many deliveries; module 47, Messaging and streaming, for the per-channel queues that decouple a burst from a rate-limited provider and carry the delivery guarantees; and module 50, Reliability and disaster recovery, for the retries, the dead letter handling, and the graceful degradation when a channel's provider goes away.
