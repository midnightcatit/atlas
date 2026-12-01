//! Lab 24: matching engines and exchange protocols.
//!
//! A matching engine applies one incoming order at a time against the book and
//! produces the trades that result. This lab builds the price-time priority engine:
//! an incoming order crosses the opposite side from the best price, oldest order
//! first, and every trade prints at the resting order's price. Whatever does not
//! fill rests in the book. Prices are integer ticks.

use std::collections::BTreeMap;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Side {
    Buy,
    Sell,
}

#[derive(Clone, Debug)]
pub struct Order {
    pub id: u64,
    pub side: Side,
    pub price: i64,
    pub qty: u64,
    pub seq: u64,
}

/// A fill. `price` is the resting order's price, `qty` the matched quantity.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Trade {
    pub resting_id: u64,
    pub incoming_id: u64,
    pub price: i64,
    pub qty: u64,
}

/// A price-time priority limit order book that matches incoming orders.
pub struct MatchingEngine {
    bids: BTreeMap<i64, Vec<Order>>,
    asks: BTreeMap<i64, Vec<Order>>,
    seq: u64,
}

impl Default for MatchingEngine {
    fn default() -> Self {
        Self::new()
    }
}

impl MatchingEngine {
    pub fn new() -> Self {
        MatchingEngine {
            bids: BTreeMap::new(),
            asks: BTreeMap::new(),
            seq: 0,
        }
    }

    pub fn best_ask(&self) -> Option<i64> {
        self.asks.keys().next().copied()
    }

    pub fn best_bid(&self) -> Option<i64> {
        self.bids.keys().next_back().copied()
    }

    pub fn depth(&self, side: Side, price: i64) -> u64 {
        let book = match side {
            Side::Buy => &self.bids,
            Side::Sell => &self.asks,
        };
        book.get(&price).map(|v| v.iter().map(|o| o.qty).sum()).unwrap_or(0)
    }

    /// Submit a limit order. Returns the trades it produced, and rests any remainder.
    pub fn limit(&mut self, id: u64, side: Side, price: i64, qty: u64) -> Vec<Trade> {
        self.seq += 1;
        let mut incoming = Order {
            id,
            side,
            price,
            qty,
            seq: self.seq,
        };
        let trades = self.match_order(&mut incoming);
        if incoming.qty > 0 {
            let book = match side {
                Side::Buy => &mut self.bids,
                Side::Sell => &mut self.asks,
            };
            book.entry(price).or_default().push(incoming);
        }
        trades
    }

    fn match_order(&mut self, incoming: &mut Order) -> Vec<Trade> {
        let mut trades = Vec::new();
        match incoming.side {
            Side::Buy => loop {
                match self.best_ask() {
                    Some(best) if best <= incoming.price => {
                        take_level(&mut self.asks, best, incoming, &mut trades);
                        if incoming.qty == 0 {
                            break;
                        }
                    }
                    _ => break,
                }
            },
            Side::Sell => loop {
                match self.best_bid() {
                    Some(best) if best >= incoming.price => {
                        take_level(&mut self.bids, best, incoming, &mut trades);
                        if incoming.qty == 0 {
                            break;
                        }
                    }
                    _ => break,
                }
            },
        }
        trades
    }
}

/// Fill against the level at `price`, oldest resting order first.
fn take_level(
    book: &mut BTreeMap<i64, Vec<Order>>,
    price: i64,
    incoming: &mut Order,
    trades: &mut Vec<Trade>,
) {
    if let Some(level) = book.get_mut(&price) {
        while !level.is_empty() && incoming.qty > 0 {
            let resting = &mut level[0];
            let fill = resting.qty.min(incoming.qty);
            trades.push(Trade {
                resting_id: resting.id,
                incoming_id: incoming.id,
                price: resting.price,
                qty: fill,
            });
            resting.qty -= fill;
            incoming.qty -= fill;
            if resting.qty == 0 {
                level.remove(0);
            }
        }
        if level.is_empty() {
            book.remove(&price);
        }
    }
}
