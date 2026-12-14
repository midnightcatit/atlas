// Tests for the matching engine starter.
//
// These cover the parts the skeleton already does: resting an order, the top
// of book, price priority across levels, cancel, and the not-crossed
// invariant. They use non-crossing orders, so they still pass once you
// implement match().
//
// Guide: /build/matching-engine, "What to check".
// Build and run:
//   clang++ -std=c++17 -Wall -Wextra test_matching_engine.cpp -o test_matching_engine && ./test_matching_engine

#include "matching_engine.hpp"

#include <cassert>
#include <cstdint>
#include <iostream>

using namespace m2m;

static int passed = 0;

#define CHECK(cond)                    \
    do {                               \
        assert(cond);                  \
        ++passed;                      \
    } while (0)

static Order make_buy(std::uint64_t id, std::int64_t price, std::uint64_t qty) {
    return Order{id, Side::Buy, price, qty, 0};
}

static Order make_sell(std::uint64_t id, std::int64_t price, std::uint64_t qty) {
    return Order{id, Side::Sell, price, qty, 0};
}

int main() {
    // An empty book has no top.
    {
        Book b;
        Top t = top(b);
        CHECK(!t.bid && !t.ask);
    }

    // A resting bid and a resting ask set the top of book, and the book is not
    // crossed because the bid is below the ask.
    {
        Book b;
        add(b, make_buy(1, 10000, 100));
        add(b, make_sell(2, 10001, 100));
        Top t = top(b);
        CHECK(t.bid && *t.bid == 10000);
        CHECK(t.ask && *t.ask == 10001);
        CHECK(!is_crossed(b));
    }

    // Price priority: the best bid is the highest price.
    {
        Book b;
        add(b, make_buy(1, 9900, 100));
        add(b, make_buy(2, 10000, 100));
        add(b, make_buy(3, 9950, 100));
        Top t = top(b);
        CHECK(t.bid && *t.bid == 10000);
    }

    // Price priority: the best ask is the lowest price.
    {
        Book b;
        add(b, make_sell(1, 10001, 100));
        add(b, make_sell(2, 10000, 100));
        Top t = top(b);
        CHECK(t.ask && *t.ask == 10000);
    }

    // A price level holds its orders in arrival order, and the index knows them.
    {
        Book b;
        add(b, make_buy(1, 10000, 100));
        add(b, make_buy(2, 10000, 50));
        CHECK(b.bids.at(10000).size() == 2);
        CHECK(b.bids.at(10000).front().id == 1);  // earliest at the front
        CHECK(b.index.size() == 2);
    }

    // Cancelling the top order moves the best price to the next level.
    {
        Book b;
        add(b, make_buy(1, 10000, 100));
        add(b, make_buy(2, 9950, 100));
        CHECK(cancel(b, 1));
        Top t = top(b);
        CHECK(t.bid && *t.bid == 9950);
        CHECK(b.index.size() == 1);
    }

    // Cancelling the only order at a level removes the level.
    {
        Book b;
        add(b, make_sell(1, 10001, 100));
        CHECK(cancel(b, 1));
        Top t = top(b);
        CHECK(!t.ask);
        CHECK(b.asks.empty());
    }

    // Cancelling an unknown id returns false.
    {
        Book b;
        add(b, make_buy(1, 10000, 100));
        CHECK(!cancel(b, 999));
        CHECK(b.index.size() == 1);
    }

    std::cout << passed << " checks passed\n";
    return 0;
}
