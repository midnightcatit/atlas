---
title: How a notification gateway works
last_reviewed: 2026-12-16
references:
  - Firebase Cloud Messaging documentation, firebase.google.com/docs/cloud-messaging
  - Twilio documentation, twilio.com/docs
  - Alex Xu, System Design Interview, 2020
---

A [[notification gateway]] takes an event, your order shipped, and delivers it over push, email, SMS, or in-app. It is not the sender of last resort: it hands each message to a provider, APNs or Twilio, and tracks whether it arrived.

:::hurry[In a hurry]
A notification gateway takes one event, your order shipped, and delivers it over push, email, SMS, or in-app. It is not the sender of last resort: it hands each message to a provider, APNs or Twilio, and tracks whether it arrived. [[fan-out]] to a queue per channel is the design, so a slow SMS provider never delays a push and each channel retries on its own policy. Dedupe is essential, because a retry after a timeout can deliver twice, so each message carries an [[idempotency key]] the provider honors, or the gateway keeps a dedupe window. The parts that bite are two. A provider's [[rate limit]] must be smoothed and queued rather than burst at. And a channel you cannot see, a push the device never receives, looks like success, so the gateway tracks the receipt and falls back to another channel, usually email, when push is not delivered. A failed send is retried with backoff, and one that keeps failing is parked rather than retried forever.
:::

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

:::beginner[Like I'm new]
Think of a mailroom that has to get one message out by whatever means each person prefers: a phone buzz, an email, a text, or a note inside an app. The mailroom does not deliver anything itself. It hands each copy to the company that runs that channel, and then watches to see whether the copy actually arrived. That is a notification gateway.

The first job is to send once. The tricky part is that a handoff can fail in a way that is not clear. If the mailroom waits and gets no answer, it does not know whether the message went out or not. If it sends again and the first one did land, the person gets two. So every message carries a tag, an idempotency key, that the receiving company recognises, so a repeat with the same tag is ignored. That is what stops a double send.

The second job is to keep a slow channel from holding up the others. If all the messages went through one line, a sluggish text provider would back up the whole mailroom. So each channel gets its own line, and each retries on its own. If one channel is failing badly, its retries are spread out with growing gaps instead of hammering it, so the failure stays put.

The third job is honesty about delivery. A phone buzz the device never receives looks, from the mailroom's side, exactly like success. So the gateway tracks the receipt from the provider, and when a push is not confirmed it falls back to a channel that can be confirmed, usually email. The one idea: hand off, send once, and keep one slow channel from dragging the rest down.
:::

[[Fan-out]] to a queue per channel is the design, so a slow SMS provider never delays a push, and each channel retries on its own. Dedupe is essential, because a retry after a timeout can deliver twice, so carry an idempotency key the provider honors or keep a dedupe window. The parts that bite are the provider rate limit, which you smooth and queue rather than burst, and the channel you cannot see: a push the device never receives looks like success, so track the receipt and fall back to email when push is not delivered.

## Check yourself

:::check[Why fan out to a queue per channel?]
So a slow SMS provider never delays a push, and each channel retries on its own rate limit and policy. A dedupe key stops a retry after a timeout delivering twice, and a receipt is tracked so a push that never arrived can fall back to email.
:::
