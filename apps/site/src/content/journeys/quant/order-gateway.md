---
title: The order gateway
last_reviewed: 2026-12-01
references:
  - Exchange order-entry protocol specifications (OUCH, FIX, SBE)
  - Risk controls under SEC Rule 15c3-5
---

The [[order gateway]] is the last hop before the exchange. It takes the orders the strategy wants to send, runs the [[pre-trade risk]] checks that a firm is required to run, encodes the order in the exchange's wire format, and puts it on the wire. It is the piece that is allowed to say no, and it has to say no in under a microsecond.

:::plain[In plain terms]
The gateway is the bouncer at the door to the exchange. Every order the firm sends passes through it, and it checks the order is sane (not too big, not too many, not obviously a mistake) before it goes out. It has to do that check fast enough that it never delays a good order.
:::

## The job

- **Pre-trade risk.** Check position limits, order size, price bands, and message rate. A bad order that reaches the exchange is a regulatory problem, not just a loss.
- **Encoding.** Turn the internal order into the exchange's binary or tag-value format.
- **Sequencing.** Stamp a client order id, so the response can be matched back to the request.
- **Throttling.** Stay inside the exchange's message-rate limits, or be disconnected.

## The API

Internally, the strategy sends a simple order:

```
send { side, price, size, symbol, type }
```

The gateway runs the checks, then the exchange sees its own format:

```
new order   symbol, side, price, size, client id, timestamp
cancel      client id
```

The risk checks are the interesting part, and they are the reason a gateway is more than a serializer. Position limits and price bands must be updated from the fill stream, so the gateway and the position keeper are in lockstep.

## The risk checks, in order

1. **Symbol and price valid.** Reject a nonsense symbol or a price outside the band in one comparison.
2. **Size.** Under the per-order and per-symbol caps.
3. **Position.** The resulting position stays inside the limit. This needs a live position, updated from fills.
4. **Rate.** The firm is inside the exchange's message budget.
5. **[[Kill switch]].** A single flag, watched by the risk desk, that stops all outgoing orders.

Each check is a branch, and the design keeps them branch-predictable and off the allocator, so the whole pass is a few hundred nanoseconds.

## Failure modes

- **A stale position.** The fill stream lags, and the gateway lets through an order that should have been blocked. This is why the position is updated on the same thread that sends.
- **A rejected order the strategy does not expect.** The gateway must report it back, or the strategy thinks it has a position it does not.
- **A dropped connection.** The exchange disconnects on a protocol violation, and every order in flight is now unknown. Recovery is a snapshot, a replay, and a reconciliation.

## Where the time goes

Encode and risk are about half a microsecond together in the journey. The cost that dwarfs them is the exchange round trip, which is why the strategy, the gateway, and the network card are all colocated and tuned: the gateway is not where you win or lose, but it is where a mistake costs the most.
