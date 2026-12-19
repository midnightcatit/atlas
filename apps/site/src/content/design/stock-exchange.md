---
title: Design a stock exchange
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Nasdaq, "The Nasdaq Matching Engine", 2019
  - LMAX Exchange, "The LMAX Architecture", 2011
  - Robert Kissell, The Science of Algorithmic Trading, 2013
---

A stock exchange matches buy and sell orders and settles trades with strict ordering. The core is a [[matching engine]]: a single, deterministic process that keeps an order book per symbol and pairs orders by price and time. Correctness means one agreed order of events, so the engine is deliberately single-threaded, and everything around it is built to feed it and to survive it.

:::hurry[In a hurry]
A stock exchange matches buy and sell orders and settles trades with strict ordering. The core is a [[matching engine]]: a single, deterministic process that keeps an order book per symbol and pairs orders by price and time. Correctness means one agreed order of events, so the engine is deliberately single-threaded, and everything around it is built to feed it and to survive it. The engine is a fold over the log: the same log in gives the same order book out, which makes recovery exact and makes every participant see one order. The [[distributed log]] is the source of truth, so a restart is a replay, not a reconciliation. Around the engine, the work is to keep it fed: gateways validate and sequence orders, a hot replica stands by, and the [[market data feed]] fans out to subscribers. The failure that bites is a non-deterministic step inside the engine, such as a wall-clock read or a hash iteration order, which makes two replays diverge and the book wrong.
:::

:::plain[In plain terms]
An exchange is a place where buy and sell orders meet. For each stock, it keeps a list of open orders and matches a buy with a sell when the prices agree, first come first served. The order of events has to be identical for everyone, so the matching runs as one process, not many.
:::

## Requirements

- Accept limit and market orders per symbol.
- Match orders by price, then by time.
- Publish trades and a [[market data feed]].
- Keep a total order of events, identical for all participants.
- Recover exactly after a crash, with no lost or duplicated trade.

Below the line: market data [[fan-out]], risk checks, and settlement. The engine is the correctness core; latency is measured in microseconds, and determinism is worth more than throughput in the engine itself.

## Core entities

- **Order:** a buy or sell, with a price, a quantity, and a [[sequence number]].
- **Order book:** the open orders per symbol, kept in price and time order.
- **Trade:** a match of a buy and a sell, with a price and a quantity.
- **Event log:** the ordered sequence of orders and trades, the source of truth.

## API

```text
new_order(symbol, side, price, qty) -> ack
cancel(order_id)
```

```text
marketdata: trade(symbol, price, qty)
```

Orders enter through a gateway, are sequenced, and are applied by the engine in order. The market data feed publishes trades to subscribers.

## High-level design

1. Orders arrive at gateways and are stamped with a sequence number.
2. A [[sequencer]] puts them in one total order and writes them to a log.
3. The matching engine applies the log in order, updating the order book.
4. Trades are written back to the log; the market data feed publishes each trade and records its offset in the same step, so a crash resumes without republishing.
5. On restart, the engine replays the log to rebuild the exact book, and the feed resumes from its last published offset rather than republishing.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a single referee who keeps the books for a game and applies every event in one straight line, one after another, never two at once. Because there is only one referee and the same events always produce the same result, anyone who kept the same list of events would end up with exactly the same score. That is the heart of a stock exchange: one deterministic process that holds the order book and matches buys and sells.

The first idea is why one process, not many. If several parts matched orders at the same time, they could each see events in a different order and disagree about who traded with whom. One line, one order of events, and everyone agrees. The engine gives up speed for being right, and that is the deliberate trade.

The second idea is that the list of events is the truth. The engine's job is to replay the list in order and update the book, and nothing else is the source of record. That means a crash is not a crisis: the engine restarts, reads the same list again, and lands on exactly the same book.

The third idea is everything built around the single engine to keep it fed. Orders arrive at the edges, are checked and given their place in line, and a stand-by copy waits to take over. Trades are handed out to everyone watching, and each one is marked in the same step it is applied, so a restart does not repeat what was already sent.

The last idea is the trap: the engine must never depend on anything that varies. If it reads the [[wall clock]], or walks a collection in an order that can change, then replaying the same list gives a different book, and the whole guarantee collapses. The one idea: one deterministic engine, a replayed history as the truth, and nothing inside it that can vary.
:::

The engine is single-threaded and deterministic: the same log in gives the same book out, which makes recovery exact and makes every participant see one order. The [[distributed log]] is the source of truth, and the engine is a fold over it, so a restart is a replay, not a reconciliation. Around the engine, the work is to keep it fed: gateways validate and sequence, a hot replica stands by, and the market data feed fans out. The failure that bites is a non-deterministic step inside the engine, such as a wall-clock read or a hash iteration order, which makes two replays diverge and the book wrong.

## Check yourself

:::check[Why must the engine be deterministic?]
The same log in gives the same order book out, so a restart is an exact replay. A non-deterministic step, like a wall-clock read or a hash iteration order, makes two replays diverge and the book wrong.
:::
