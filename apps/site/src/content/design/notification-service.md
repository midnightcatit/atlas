---
title: Design a notification service
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - IETF, RFC 8030, Generic Event Delivery Using HTTP Push, 2016
  - Google, Firebase Cloud Messaging documentation, 2024
  - Apple, "Sending notification requests to APNs", Apple Developer Documentation, 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
---

A notification service takes an event, such as a new message or a payment, and delivers it to the right people over the channels they use: app push, email, SMS, and an in-app note. The event is one; the recipients are millions; the channels are several, each owned by a different provider with its own [[rate limit]] and its own way of failing.

:::hurry[In a hurry]
A notification service takes one event and delivers it to the right people over the channels they use: push, email, SMS, and an in-app note. The event is one, the recipients are millions, and the channels belong to other companies, each with its own [[rate limit]] and its own way of failing. An event arrives on a [[distributed log]] keyed by recipient so a user's notifications stay ordered, a worker resolves the user's preferences and builds one message per channel, and each message is queued per channel so a slow provider cannot block the others. Each sender calls its provider and records a receipt, a failed send is retried with backoff, and one that keeps failing goes to a [[dead letter queue]]. Delivery is [[at-least-once]], so every message carries an event id and the receiver dedupes; a retry after a timeout must not send the same email twice. The failure that bites is a provider that starts failing slowly: without backoff the retries pile up, the queue saturates, and unrelated notifications stop flowing. Backoff and a [[circuit breaker]] per provider keep one channel's trouble from spreading.
:::

:::plain[In plain terms]
One event, like "your ride arrived", has to reach a person on whatever channel they use. The service decides who gets it and how, hands each message to the provider that owns that channel, and retries without sending the same thing twice. The channels are other companies' systems, so delivery is at best once.
:::

## Requirements

- Take one event and deliver it to many recipients over push, email, SMS, and in-app.
- Respect per-user preferences: which channels, quiet hours, opt-outs.
- Do not lose a notification the user asked for, and do not deliver it twice.
- Handle provider errors and rate limits with retries and backoff.
- Track delivery receipts and suppress duplicates by event id.

Below the line: templating, localization, and scheduling. Delivery is [[at-least-once]], so [[idempotency]] is the reader's job. The system must degrade per channel, so one bad provider does not stall the rest.

## Core entities

- **Event:** the trigger, with a type and a payload, carrying a unique event id.
- **Subscription:** a user's preference per channel, including opt-outs and quiet hours.
- **Message:** one unit of delivery for one user on one channel, derived from an event.
- **Delivery receipt:** the provider's confirmation or failure, the basis for a retry.
- **Template:** the per-channel rendering of an event into a message body.

## API

The service is fed by an internal event, and it calls provider APIs outbound.

```text
notify(event)  # internal: type, recipients, payload, event_id
```

```http
POST https://fcm.googleapis.com/v1/projects/{id}/messages:send
{ "message": { "token": "...", "notification": { "title": "Ride arrived" }, "data": { "event_id": "e_7f2" } } }
```

The inbound call is an event; the outbound calls are to APNs, FCM, Twilio, and an email provider. The gateway dedupes by `(event_id, channel, recipient)` after a confirmed send, so a retry of a confirmed send is dropped; a timeout with no confirmation is retried, which can duplicate, so the receiver dedupes the event id it gets.

## High-level design

1. An event arrives on a [[distributed log]] keyed by recipient, so one user's notifications stay ordered.
2. A worker resolves the user's subscriptions and builds one message per channel.
3. Each message is queued per channel, so a slow provider cannot block the others.
4. A per-channel sender calls the provider and records a delivery receipt.
5. A failed send is retried with backoff; one that keeps failing goes to a [[dead letter queue]].

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Imagine a front desk that has to tell many people about one thing, like a flight gate change, and each person wants to hear it their own way: a phone alert, an email, a text, or a note in an app. The desk does not deliver anything itself. It decides who should hear the news and how, then hands each copy to the company that runs that channel. That is a notification service.

The first idea is that one event becomes many messages. A single gate change might become an alert for some, an email for others, and nothing at all for people who opted out or are asleep. So the service reads each person's preferences and makes one message per person per channel, then sends each channel down its own line. Keeping the channels apart means a slow text provider cannot hold up the phone alerts.

The second idea is that the channels are other companies, so delivery goes wrong in ways you cannot see. A phone alert the device never receives looks, from the desk's side, just like success. So the service records a receipt from each provider and, when a channel cannot confirm, falls back to one that can, usually email.

The third idea is doing this without sending twice. If a handoff times out, the service does not know whether the message went out, so a retry can duplicate, and the receiver uses the event id to ignore the repeat. And when a provider starts failing slowly, the service spreads the retries out instead of hammering it, so one channel's trouble does not fill the queue and stall the rest. The one idea: fan one event out per channel, confirm each delivery, and keep a bad channel from dragging the others down.
:::

The [[fan-out]] runs through a [[notification gateway]] that hides each provider behind one interface, so adding a channel does not touch the core. Per-channel queues isolate providers, and each has its own retry policy and rate limit, because APNs, FCM, and Twilio fail differently. Delivery is at-least-once, so every message carries the event id and the receiver dedupes; a retry after a timeout must not send the email twice. The failure that bites is a provider that starts failing slowly: without backoff the retries pile up, the queue saturates, and unrelated notifications stop flowing too. Backoff and a [[circuit breaker]] per provider keep one channel's trouble from spreading.

## Check yourself

:::check[Why give each channel its own retry policy and backoff?]
APNs, FCM, and Twilio fail differently, and a provider that starts failing slowly would pile up retries and saturate the queue without backoff. Per-channel isolation and a circuit breaker keep one channel's trouble from spreading.
:::
