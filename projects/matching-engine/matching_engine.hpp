// A price-time priority limit order book, the core of an exchange.
//
// Guide: /build/matching-engine
//   Step 1 defines orders, trades, and integer tick prices.
//   Step 2 chooses the book structure: a map from price to a FIFO queue.
//   Step 6 reads the top of book and protects the not-crossed invariant.
//
// This skeleton already does: the data model, resting an order, cancelling an
// order, and reading the top of book. The interesting work is left for you:
// Step 3, the matching loop, and the policies around it.

#pragma once

#include <cstdint>
#include <deque>
#include <functional>
#include <map>
#include <optional>
#include <unordered_map>
#include <vector>

namespace m2m {

enum class Side { Buy, Sell };

struct Order {
    std::uint64_t id;         // exchange-assigned, unique
    Side side;
    std::int64_t price;       // in ticks, never a float (Step 8: determinism)
    std::uint64_t qty;        // remaining quantity
    std::uint64_t seq = 0;    // arrival sequence, for time priority
};

struct Trade {
    std::int64_t price;
    std::uint64_t qty;
    std::uint64_t maker_id;   // the resting order
    std::uint64_t taker_id;   // the incoming order
    std::uint64_t seq;        // monotonic trade sequence
};

// Step 2: bids high-to-low, asks low-to-high, so begin() is the best price on
// each side. The map gives price priority and the deque gives time priority.
// The index finds a resting order by id without scanning the book.
//
// Note: bids and asks have different comparators, so they are different types
// and cannot share one reference. add() and cancel() branch on the side.
struct Book {
    std::map<std::int64_t, std::deque<Order>, std::greater<std::int64_t>> bids;
    std::map<std::int64_t, std::deque<Order>> asks;
    std::unordered_map<std::uint64_t, Order*> index;  // id -> resting order
    std::vector<Trade> tape;                           // the trade tape (Step 7)
    std::uint64_t next_trade_seq = 1;
    std::uint64_t next_seq = 1;
};

// Step 6: the top of book. The spread is the gap between bid and ask.
struct Top {
    std::optional<std::int64_t> bid;
    std::optional<std::int64_t> ask;
};

inline Top top(const Book& b) {
    Top t;
    if (!b.bids.empty()) t.bid = b.bids.begin()->first;
    if (!b.asks.empty()) t.ask = b.asks.begin()->first;
    return t;
}

// Step 6: the invariant to protect. After every operation the best bid must be
// below the best ask. A crossed book is always a bug.
inline bool is_crossed(const Book& b) {
    Top t = top(b);
    if (!t.bid || !t.ask) return false;
    return *t.bid >= *t.ask;
}

// Step 3: the matching loop. Fill the incoming order against the opposite side
// while it crosses, print each fill at the resting price, and stop when the
// order is filled or the price is no longer acceptable. Push a tape record per
// fill with next_trade_seq++.
//
// TODO: implement match(). Walk b.asks for a buy and b.bids for a sell, take
// the best opposite price, fill from the front of its queue, and erase a level
// when it empties. A limit order stops when the level is no longer acceptable;
// a market order keeps going while any opposite liquidity remains.
inline void match(Book& b, Order& in) {
    (void)b;
    (void)in;
    // Left for you (Step 3).
}

// Step 4: an order either trades now or rests. match() runs first; whatever is
// left rests at the back of its price level.
//
// TODO (Step 5): a market order that does not fill completely has no price to
// rest at. Most venues cancel the remainder. Encode that policy in one place.
inline void add(Book& b, Order in) {
    in.seq = b.next_seq++;
    match(b, in);                       // crosses once match() is implemented
    if (in.qty == 0) return;            // fully filled, nothing rests
    if (in.side == Side::Buy) {
        b.bids[in.price].push_back(in);         // back of the queue
        b.index[in.id] = &b.bids[in.price].back();
    } else {
        b.asks[in.price].push_back(in);
        b.index[in.id] = &b.asks[in.price].back();
    }
}

// Step 5: remove a resting order and keep the best price honest.
inline bool cancel(Book& b, std::uint64_t id) {
    auto found = b.index.find(id);
    if (found == b.index.end()) return false;   // already filled or gone
    Order* o = found->second;
    if (o->side == Side::Buy) {
        auto it = b.bids.find(o->price);
        auto& queue = it->second;
        for (auto q = queue.begin(); q != queue.end(); ++q) {
            if (q->id == id) { queue.erase(q); break; }
        }
        if (queue.empty()) b.bids.erase(it);    // erase the level last
    } else {
        auto it = b.asks.find(o->price);
        auto& queue = it->second;
        for (auto q = queue.begin(); q != queue.end(); ++q) {
            if (q->id == id) { queue.erase(q); break; }
        }
        if (queue.empty()) b.asks.erase(it);
    }
    b.index.erase(found);
    return true;
}

}  // namespace m2m
