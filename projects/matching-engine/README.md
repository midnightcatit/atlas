# matching-engine starter

A runnable skeleton for the matching engine guide. It is the core of an
exchange: a price-time priority limit order book that accepts buy and sell
orders, keeps the best price on each side, and cancels orders by id.

Guide: /build/matching-engine

## What is here

- `matching_engine.hpp`: the book. `Order`, `Trade`, the bid and ask maps, the
  id index, `add`, `cancel`, `top`, and `is_crossed`. The matching loop
  (Step 3) is a clear TODO.
- `test_matching_engine.cpp`: checks the parts the skeleton already does.

The data model matches the guide. Prices are integer ticks, never a float,
because two machines must produce the same trades from the same input.

## Run it

Needs a C++17 compiler (clang++ or g++) and the standard library only. No
packages, no build system.

Build and run the tests in one line:

    clang++ -std=c++17 -Wall -Wextra test_matching_engine.cpp -o test_matching_engine && ./test_matching_engine

`g++` works the same way if that is what you have:

    g++ -std=c++17 -Wall -Wextra test_matching_engine.cpp -o test_matching_engine && ./test_matching_engine

## What to build first

An order rests, cancels, and reports the top of book. The matching is left for
you. Work in this order:

1. Step 3: implement `match()`. Walk the best opposite price, fill from the
   front of its queue, print each fill at the resting price, append a tape
   record per fill, and erase a level when it empties. A limit order stops when
   the level is no longer acceptable; a market order keeps going while any
   opposite liquidity remains.
2. Step 5: decide the policy for a market order that does not fill completely,
   and encode it in one place.
3. Step 7: keep the tape append-only and its sequence numbers monotonic.
4. Step 6: assert the book is not crossed after every event.

This is not the only test to grow into. The guide's "What to check" list has
the partial fill, the market order that walks several levels, the FIFO rule
within a level, and the not-crossed assertion after every operation.
