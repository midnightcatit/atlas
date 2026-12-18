---
title: Build a matching engine
last_reviewed: 2026-12-01
references:
  - Harris, Trading and Exchanges: Market Microstructure for Practitioners, Oxford University Press, 2003
  - CME Group, "Matching Algorithms", CME Globex client systems documentation
  - Nasdaq, "TotalView-ITCH 5.0 Specification", Nasdaq Trader
  - O'Hara, Market Microstructure Theory, Blackwell, 1995
---

You will build the core of an exchange: a [[limit order book]] that accepts buy and sell orders, matches the ones that cross under [[price-time priority]], and writes a trade tape. It handles limit orders, market orders, partial fills, and cancels, and it keeps the book uncrossed at all times.

It is worth building because the order book is the data structure the whole trading business reads, and its rules are the reason a quote means what it does. Every quote you see on a screen is the top of one of these books, and every trade is a match this code would have produced.

:::plain[In plain terms]
A [[matching engine]] keeps two sorted lists of waiting orders, buys and sells. A new order checks the best price on the other side. If it crosses, the two orders trade and a record of the trade is appended. If it does not cross, the order joins its list and waits. Better prices go first, and at the same price the order that arrived earlier goes first.
:::

## Step 1: Define orders, trades, and prices

Use integer prices, counted in the venue's smallest tick. [[Floating point]] is banned from this path, because two machines must produce the same trades from the same input, and floating point will not promise that.

```cpp
#include <cstdint>
#include <deque>
#include <map>
#include <unordered_map>
#include <vector>
#include <optional>

enum class Side { Buy, Sell };

struct Order {
    uint64_t id;        // exchange-assigned, unique
    Side side;
    int64_t price;      // in ticks, never a float
    uint64_t qty;       // remaining quantity
    uint64_t seq;       // arrival sequence, for price-time priority
};

struct Trade {
    int64_t price;
    uint64_t qty;
    uint64_t maker_id;  // the resting order
    uint64_t taker_id;  // the incoming order
    uint64_t seq;       // monotonic trade sequence
};
```

A [[limit order]] carries a price. A [[market order]] carries no price and takes whatever is available. The [[maker]] is the resting order, the [[taker]] is the incoming one, and the trade prints at the maker's price, which is the price the resting order asked for.

## Step 2: Choose the book structure

For each side, keep a map from price to a first-in-first-out queue of orders. Bids are sorted from the highest price down, asks from the lowest price up, so the top of each map is the best price.

```cpp
struct Book {
    // Bids: highest price first. Asks: lowest price first.
    std::map<int64_t, std::deque<Order>, std::greater<int64_t>> bids;
    std::map<int64_t, std::deque<Order>> asks;
    std::unordered_map<uint64_t, Order*> index; // id -> resting order
    std::vector<Trade> tape;
    uint64_t next_trade_seq = 1;
};
```

The map gives price priority for free, because its iteration order is the price order. The deque gives time priority for free, because you push to the back and fill from the front. The `index` is what makes a cancel fast: it finds the resting order by id without scanning the book.

:::figure[order-book-ladder]

## Step 3: Match an incoming order

The matching loop is the heart of the engine. For a limit order, keep matching while the best opposite price is acceptable and quantity remains. For a market order, keep matching while any opposite liquidity remains.

```cpp
// Fill the incoming order against the opposite side.
// Returns when the order is filled or can no longer cross.
void match(Book& b, Order& in) {
    auto& opposite = (in.side == Side::Buy) ? b.asks : b.bids;
    while (in.qty > 0 && !opposite.empty()) {
        auto it = opposite.begin();               // best opposite price
        int64_t level_price = it->first;
        // A limit order stops when the level is no longer acceptable.
        if (in.side == Side::Buy && in.price < level_price) break;
        if (in.side == Side::Sell && in.price > level_price) break;

        auto& queue = it->second;                 // FIFO at this price
        while (in.qty > 0 && !queue.empty()) {
            Order& maker = queue.front();         // earliest order first
            uint64_t fill = std::min(in.qty, maker.qty);
            b.tape.push_back({level_price, fill, maker.id, in.id, b.next_trade_seq++});
            in.qty -= fill;
            maker.qty -= fill;
            if (maker.qty == 0) {
                b.index.erase(maker.id);
                queue.pop_front();                // fully filled, leaves the book
            }
        }
        if (queue.empty()) opposite.erase(it);    // empty level, drop it
    }
}
```

Two rules are doing the work here. The trade price is `level_price`, the maker's price, so a marketable order that crosses gets the better of the two prices. And the fill walks the queue from the front, so at one price the earliest order is served first. That is [[price-time priority]], and it is why [[queue position]] is worth money: the order at the front of a level is the first to trade.

:::figure[fifo-vs-prorata]

Some venues use [[pro-rata]] instead, splitting a fill across the resting orders at a level in proportion to their size. [[FIFO]] rewards being early; pro-rata rewards being large. The loop above is FIFO, and swapping in a pro-rata split is a change to the inner loop only, which is the point of keeping the rules in one place.

## Step 4: Add an order

An order either trades now or rests. After matching, whatever quantity is left joins the book, and it is placed at the back of its price level.

```cpp
void add(Book& b, Order in) {
    match(b, in);                                 // trade what crosses
    if (in.qty == 0) return;                      // fully filled, nothing rests
    auto& side = (in.side == Side::Buy) ? b.bids : b.asks;
    side[in.price].push_back(in);                 // back of the queue
    b.index[in.id] = &side[in.price].back();
}
```

A market order that does not fill completely is the one case worth a policy decision. Most venues cancel the remainder, because a market order that rests would have no price. Encode that policy in one place and test it.

## Step 5: Cancel an order

A cancel removes a resting order and leaves everything else where it is.

```cpp
bool cancel(Book& b, uint64_t id) {
    auto found = b.index.find(id);
    if (found == b.index.end()) return false;     // already filled or gone
    Order* o = found->second;
    auto& side = (o->side == Side::Buy) ? b.bids : b.asks;
    auto it = side.find(o->price);
    auto& queue = it->second;
    for (auto q = queue.begin(); q != queue.end(); ++q) {
        if (q->id == id) { queue.erase(q); break; }
    }
    if (queue.empty()) side.erase(it);            // keep the best price honest
    b.index.erase(found);
    return true;
}
```

Removing the middle of a deque is a linear scan, which is fine for a first version and wrong for production. The usual fix is to store a list iterator in the index so the erase is constant time, at the cost of a little memory. Note the small trap: erasing from the map while holding an iterator into it invalidates that iterator, so erase the level last.

## Step 6: Read the top of book

The best bid and best ask are the first entries of the two maps, and the [[spread]] is the gap between them.

```cpp
struct Top { std::optional<int64_t> bid, ask; };

Top top(const Book& b) {
    Top t;
    if (!b.bids.empty()) t.bid = b.bids.begin()->first;
    if (!b.asks.empty()) t.ask = b.asks.begin()->first;
    return t;
}
```

:::figure[matching-engine-flow]

The invariant to protect is that the book is never crossed: after every operation, the best bid is below the best ask. If matching is correct, an incoming order consumes any crossing liquidity, so the two sides can never overlap. A crossed book is always a bug, and a cheap assertion after every event will catch it immediately.

## Step 7: The trade tape and sequence numbers

Every fill appends a [[trade lifecycle]] record with a monotonic [[sequence number]]. The tape is the audit trail and the thing a downstream system replays. Keep it append-only and never renumber it.

## Step 8: Determinism

Apply events one at a time, in one order, and the engine is deterministic: the same input produces the same tape on any machine. This is why prices are integers and why the sequence number is assigned by the engine, not by the clock. A matching engine that depends on wall-clock time or thread scheduling is not reproducible, and a non-reproducible engine cannot be reconciled after a failure.

## What to check

- A buy limit that crosses a resting sell fills at the resting sell's price.
- A partial fill leaves the correct remainder resting or cancelled, by your stated policy.
- A market order walks several levels and stops when the book is empty.
- A cancel of the order at the best price moves the best price to the next level.
- A cancel of the only order at a level removes the level entirely.
- FIFO: two orders at the same price fill in arrival order.
- After every operation, assert the book is not crossed.
- Quantity never goes negative and never exceeds the incoming order.

The failure modes worth trying on purpose:

- A stale best price after cancelling the top order.
- A crossed book from a matching loop that stops one fill too early.
- Iterator invalidation from erasing a map entry while iterating it.
- A self-trade, where one participant's order matches their own, which most venues prevent.
- Price drift from ever storing a price as a float.

## Where to go next

Read module 29 for the [[limit order book]] and [[market microstructure]], the spread, depth, and [[adverse selection]]; and module 30 for [[matching engine]] internals, the FIFO and pro-rata rules, auctions, and the [[fix]] and [[itch]] protocols that carry orders and market data on the wire.
