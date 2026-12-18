---
title: Design an AI chatbot
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - OpenAI, "Streaming API responses", 2024
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Lewis et al., "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", NeurIPS, 2020
  - Google, "Site Reliability Engineering", O'Reilly, 2016
---

An AI chatbot serves streaming model completions with conversation state and rate limits. The model call is slow, seconds long, and expensive, so the design streams tokens to the user as they arrive, keeps the conversation so the next turn has context, and limits how often each user can call. The hard parts are the slow backend, the cost, and the state.

:::plain[In plain terms]
You type a message, and the bot answers a word at a time, so you see it appear instead of waiting. The model runs on a slow, costly backend, so the system streams the reply, remembers the conversation, and stops one user from overloading the service. Much of the work is queueing and limits, not the model itself.
:::

## Requirements

- Take a user message and return a model reply.
- Stream the reply token by token as it is generated.
- Keep conversation state, so the next turn has context.
- [[Rate limit]] per user and per key.
- Handle a slow or failing model backend.

Below the line: retrieval over a knowledge base, tools, and moderation. The model call is the bottleneck, so the design is a queue and a stream, not a fast request. A reply that starts in a second is fine; one that waits for the whole answer is not.

## Core entities

- **Conversation:** the ordered messages, the context for the next turn.
- **Message:** one user or assistant turn.
- **Completion:** the model's generated reply, streamed as tokens.
- **Usage:** tokens and cost per user, the basis for limits.

## API

```text
WS /v1/chat
<- { "message": "explain CRDTs" }
-> { "delta": "A CRDT" } ... -> { "done": true }
```

The client opens a stream and sends a message; the server streams tokens back and closes when done.

## High-level design

1. The message is rate limited and appended to the conversation.
2. The conversation context is assembled and sent to the model backend.
3. The model streams tokens, which are forwarded to the client as they arrive.
4. The completed reply is stored in the conversation.
5. Usage is metered, and a limit is enforced on the next request.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

The design is a streaming proxy in front of a slow, expensive backend. Tokens are forwarded as they arrive, so the user sees progress in a second while the full reply takes many seconds. Conversation state is stored per user, and the context window is bounded, so older turns are summarized or dropped rather than growing without limit. The failure that bites is cost and overload: one user can burn the budget with a loop, so requests are [[rate limit]]ed per user and per key, the context is capped, and a [[circuit breaker]] opens when the backend degrades, returning a clear error rather than piling up calls. Where answers need a knowledge base, retrieval runs before the model call.

## Check yourself

:::check[Why does the chatbot stream tokens as they arrive instead of waiting for the full reply?]
The backend is slow and expensive, so streaming shows progress in about a second while the full answer takes much longer. It also caps the context per user and rate limits per key to bound cost, and a circuit breaker opens when the backend degrades.
:::
