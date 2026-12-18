---
title: The click event
last_reviewed: 2026-12-18
references:
  - DOM Living Standard, Events
  - WHATWG Fetch Standard
  - Martin Kleppmann, Designing Data-Intensive Applications, on request boundaries
---

The click starts as an input event. A button is pressed, the browser builds an event object, and a handler attached to that button runs. Everything after this point happens because that small program asked for it.

:::plain[In plain terms]
The click is a message from the mouse to the page. The page has a function waiting for that message, and the function decides what the click means. Here it means "buy this", so the function sends a request to a server.
:::

## An event, then a handler

The browser does not run your business logic when the mouse goes down. It records what happened, where, and on which element, then looks for a handler that wants that kind of event. The handler is an ordinary program: read the state, check what was clicked, and decide the next step. It is module 01's exact list of instructions, running in the page.

The handler should be short. It does not price the order, check the stock, or write the order down. Those are the service's jobs, and they need state the page does not own. The handler turns one event into one request and gets out of the way.

## The event becomes a request

The request is a fetch: a method, a URL, some headers, and a body. Module 46 covers what those parts mean. For a buy, the method is usually a POST, the body names the item and the quantity, and the headers carry the identity the service will check.

Two details matter before the request leaves. A safe method such as GET can be retried freely, but a POST that creates an order cannot. The page therefore needs an [[idempotency key]], so a lost reply does not become a second order. And the page has to decide what to show while it waits, because the click's next visible state is a pending button, not the finished order.

## What the click has not done yet

At this station the click has not touched the network, the server, or the database. It is still an event in a browser, and the request is a plan. That distinction is the reason the next station can fail without the click having changed any state at all.

The click leaves the browser when DNS, [[TCP]], and [[TLS]] have done their work. Until then the request is sitting in the page, waiting for an address and a private channel.
