---
title: How a notification gateway works
last_reviewed: 2026-12-16
references:
  - Firebase Cloud Messaging documentation, firebase.google.com/docs/cloud-messaging
  - Twilio documentation, twilio.com/docs
  - Alex Xu, System Design Interview, 2020
---

A [[notification gateway]] takes an event, your order shipped, and delivers it over push, email, SMS, or in-app. It is not the sender of last resort: it hands each message to a provider, APNs or Twilio, and tracks whether it arrived.

:::plain[In plain terms]
A notification gateway sends your message out through the channels a user chose, like a phone push or an email. It hands each one to a delivery service, watches for the receipt, and retries if it fails.
:::

## Requirements

### Above the line

- Deliver an event over the chosen channels.
- Send once per event, not twice.
- Track whether it arrived.

### Below the line

- Retry a failed send with backoff.
- Smooth a provider's [[rate limit]].
- Fall back when a channel is not delivered.

## Core entities

- **Event:** the thing to notify about.
- **Channel:** push, email, SMS, or in-app.
- **Provider:** the service that delivers, APNs or Twilio.
- **Receipt:** the provider's accepted or failed answer.
- **[[Idempotency key]]:** the value that stops a double send.

## API

The producer sends one event; the gateway fans it out and tracks each channel.

```text
notify(user=42, event="order_shipped", id=evt_9)
-> push: accepted, email: queued
```

## High-level design

1. A producer sends a notify event.
2. The gateway resolves the user's channels and preferences.
3. It enqueues the work per channel.
4. A worker calls the provider and records the receipt.
5. A failure is retried with backoff, and a dead one is parked.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

[[Fan-out]] to a queue per channel is the design, so a slow SMS provider never delays a push, and each channel retries on its own. Dedupe is essential, because a retry after a timeout can deliver twice, so carry an idempotency key the provider honors or keep a dedupe window. The parts that bite are the provider rate limit, which you smooth and queue rather than burst, and the channel you cannot see: a push the device never receives looks like success, so track the receipt and fall back to email when push is not delivered.

## Check yourself

:::check[Why fan out to a queue per channel?]
So a slow SMS provider never delays a push, and each channel retries on its own rate limit and policy. A dedupe key stops a retry after a timeout delivering twice, and a receipt is tracked so a push that never arrived can fall back to email.
:::
