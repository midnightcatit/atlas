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

:::hurry[In a hurry]
An AI chatbot answers a message with a model completion, and three facts shape the design: the model call is slow, the model is expensive, and the conversation is stateful. The backend takes seconds, so the reply is streamed token by token and the user sees it appear instead of waiting for the whole answer. The conversation is stored per user so the next turn has context, and the context window is bounded, so older turns are summarized or dropped rather than growing without limit. Calls are [[rate limit]]ed per user and per key, because one caller in a loop can burn the whole token budget, which is the failure that bites. When the backend degrades a [[circuit breaker]] opens, returning a clear error rather than piling up calls that will time out. The trade-off is that the reply starts in about a second but cannot be corrected mid-stream, and the context is capped even when a user wants to keep all of it.
:::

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


:::beginner[Like I'm new]
A chatbot looks like a chat box, but the hard work behind it is not the wording, it is the wait and the cost. The model that writes the answer runs on a separate, expensive machine and takes seconds to reply. If the chat waited for the whole answer it would feel broken, so the answer is sent out word by word as the model produces it, and the reader sees progress almost at once.

The system also has to remember the conversation, because the next reply depends on what came before. It keeps the turns for each user, but a conversation cannot grow forever: older parts are shortened or dropped once the history is long, so the model is never handed more than it can handle. Each request is also counted, per user and per key, so no single caller can run up an unbounded bill.

Think of a busy help desk with one slow expert behind it. Callers should hear the answer forming rather than silence, the queue should be bounded so it cannot grow forever, and one caller who keeps redialing should be cut off so the desk stays open for everyone. When the expert is overwhelmed, a switch trips and new callers get a clear try again instead of being left hanging. The one idea to carry: stream the reply, cap the memory, and limit the calls, because the model is the slow, costly part.
:::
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
