---
title: Design an online auction
last_reviewed: 2026-12-16
status: built
diagram: false
references:
  - eBay, "eBay Architecture", 2015
  - Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
  - Alex Xu, System Design Interview, Volume 2, 2022
  - Leslie Lamport, "Time, Clocks, and the Ordering of Events", CACM, 1978
---

An online auction runs time-boxed bidding with strict ordering and fairness. Every bid must be applied in the order it was accepted, the highest bid at the close wins, and no bid may be lost or reordered.

:::hurry[In a hurry]
An online auction runs time-boxed bidding with strict ordering and fairness. Every bid must be applied in the order it was accepted, the highest bid at the close wins, and no bid may be lost or reordered. The auction is a single-writer problem: one log per auction, every bid appended in order, so the price is a fold over the log and the winner is the last valid bid at the close. The log is partitioned by auction, so different auctions run in parallel. The close is decided by one authority that appends a close marker to the same log, so the winner is the last bid before the marker and bids and the close share one sequence. A bid carries an [[idempotency key]], so a retry after a timeout does not double-place. The failure that bites is the sniping bid: the authority checks the deadline as it accepts each bid, so a bid that arrives after the deadline is rejected even if the close marker has not landed yet.
:::

:::plain[In plain terms]
People bid on an item until a deadline, and the highest bid when the clock runs out wins. The order of bids matters, because a bid only counts if it beats the current price. The system accepts bids in one agreed order, rejects the ones that are too low, and closes the auction once.
:::

## Requirements

- Accept a bid and apply it in a total order.
- Reject a bid that does not beat the current price.
- Show the current price and the time left.
- Close the auction at the deadline and pick the winner.
- Notify the winner and the seller.

Below the line: proxy bidding, reserve prices, and anti-sniping extensions. Ordering is the core guarantee; the price is a derived value from the ordered bid log. A late bid is a bid after the deadline, and the deadline is a single agreed time.

## Core entities

- **Auction:** an item with a start, an end, and a state.
- **Bid:** `(auction, bidder, amount, seq)`, applied in `seq` order.
- **Price:** the current highest bid, derived from the ordered log.
- **Winner:** the bid at the close, decided once.

## API

```http
POST /v1/auctions/{id}/bids   { "amount": 5000, "idempotency_key": "..." }
GET  /v1/auctions/{id}
```

```json
{ "price": 5000, "ends_at": "...", "highest_bidder": "u_2" }
```

The bid carries an [[idempotency key]], so a retry after a timeout does not double-place. The read returns the derived price and the deadline.

## Deep dives

Three rungs, from what to know to what actually bites in production.

## Final design

:::beginner[Like I'm new]
Think of a live auction room with one auctioneer and one gavel. Bids come fast, and the order they are heard matters: a bid only counts if it beats the price at the moment the auctioneer hears it. Two people call the same number in the same second, and only one can be second; the auctioneer decides, once, and everyone accepts that order. That is the whole problem of an online auction.

So each auction gets its own single line, and every bid is written onto that line in the order the auctioneer accepts it. The current price is not stored separately; it is just the highest bid on the line so far. That is clean, because the price can always be rebuilt by reading the line from the start. Different items run on their own lines, so a busy item does not slow a quiet one.

The close has to be just as ordered. A single authority writes a marker onto the line at the deadline, and the winner is the last valid bid before that marker. Because bids and the close share one line, there is a single agreed order for everything, and no bid can sneak in after the marker.

One problem is the nervous bidder who taps twice. A tap that times out and is sent again could place the same bid twice. So each bid carries a tag, an idempotency key, and a repeat with the same tag is ignored. The other problem is the last-second bid: the authority checks the clock as it accepts each bid, so a bid that arrives after the deadline is turned away even before the close marker is written. The one idea: one ordered line per auction, one authority to close it, and a tag to stop a double tap.
:::

The auction is a single-writer problem: one log per auction, every bid appended in order, so the price is a fold over the log and the winner is the last valid bid at the close. The log is partitioned by auction, so different auctions run in parallel. The close is decided by one authority that appends a close marker to the same log, so the winner is the last bid before the marker and bids and the close share one sequence. The failure that bites is the sniping bid: the authority checks the deadline as it accepts each bid, so a bid that arrives after the deadline is rejected even if the close marker has not landed yet.

## Check yourself

:::check[Why is each auction a single-writer log with the close as a marker?]
Every bid is appended in order, so the price is a fold over the log and the winner is the last valid bid before the close marker. Bids and the close share one sequence, so a bid after the deadline is rejected even before the marker lands.
:::
