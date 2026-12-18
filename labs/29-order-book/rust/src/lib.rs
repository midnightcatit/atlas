//! Lab 23: market microstructure and order books.
//!
//! A limit order book is two sorted lists of resting orders with a rule for who
//! fills first. This lab builds the book: a price-level map for each side, holding
//! orders in arrival order, with add, cancel, and the top-of-book queries. Prices
//! are integer ticks, so there is no floating-point drift in the book.

use std::collections::{BTreeMap, HashMap};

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

/// A limit order book with price levels and FIFO order at each level.
pub struct OrderBook {
    bids: BTreeMap<i64, Vec<Order>>,
    asks: BTreeMap<i64, Vec<Order>>,
    by_id: HashMap<u64, (Side, i64)>,
    seq: u64,
}

impl Default for OrderBook {
    fn default() -> Self {
        Self::new()
    }
}

impl OrderBook {
    pub fn new() -> Self {
        OrderBook {
            bids: BTreeMap::new(),
            asks: BTreeMap::new(),
            by_id: HashMap::new(),
            seq: 0,
        }
    }

    /// Add a resting order. Later orders at the same price queue behind earlier ones.
    pub fn add(&mut self, id: u64, side: Side, price: i64, qty: u64) -> Order {
        self.seq += 1;
        let order = Order {
            id,
            side,
            price,
            qty,
            seq: self.seq,
        };
        let book = match side {
            Side::Buy => &mut self.bids,
            Side::Sell => &mut self.asks,
        };
        book.entry(price).or_default().push(order.clone());
        self.by_id.insert(id, (side, price));
        order
    }

    /// Remove an order. Returns false if it is not in the book.
    pub fn cancel(&mut self, id: u64) -> bool {
        let Some((side, price)) = self.by_id.remove(&id) else {
            return false;
        };
        let book = match side {
            Side::Buy => &mut self.bids,
            Side::Sell => &mut self.asks,
        };
        if let Some(level) = book.get_mut(&price) {
            level.retain(|o| o.id != id);
            if level.is_empty() {
                book.remove(&price);
            }
        }
        true
    }

    /// The highest buy price, or None if there are no bids.
    pub fn best_bid(&self) -> Option<i64> {
        self.bids.keys().next_back().copied()
    }

    /// The lowest sell price, or None if there are no asks.
    pub fn best_ask(&self) -> Option<i64> {
        self.asks.keys().next().copied()
    }

    /// The gap between best bid and best ask, or None if a side is empty.
    pub fn spread(&self) -> Option<i64> {
        Some(self.best_ask()? - self.best_bid()?)
    }

    /// Halfway between best bid and best ask.
    pub fn midpoint(&self) -> Option<f64> {
        Some((self.best_bid()? + self.best_ask()?) as f64 / 2.0)
    }

    /// Total resting quantity at a price on a side.
    pub fn depth(&self, side: Side, price: i64) -> u64 {
        let book = match side {
            Side::Buy => &self.bids,
            Side::Sell => &self.asks,
        };
        book.get(&price).map(|v| v.iter().map(|o| o.qty).sum()).unwrap_or(0)
    }

    /// The order ids at a level, in time priority order. Exposed for tests.
    pub fn level_ids(&self, side: Side, price: i64) -> Vec<u64> {
        let book = match side {
            Side::Buy => &self.bids,
            Side::Sell => &self.asks,
        };
        book.get(&price).map(|v| v.iter().map(|o| o.id).collect()).unwrap_or_default()
    }
}
