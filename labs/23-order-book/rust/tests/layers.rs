//! The book checked against the operations that change it.

use orderbook::{OrderBook, Side};

#[test]
fn best_bid_and_ask_track_the_extremes() {
    let mut book = OrderBook::new();
    book.add(1, Side::Buy, 9999, 500);
    book.add(2, Side::Buy, 9998, 900);
    book.add(3, Side::Sell, 10001, 300);
    book.add(4, Side::Sell, 10002, 800);
    assert_eq!(book.best_bid(), Some(9999));
    assert_eq!(book.best_ask(), Some(10001));
    assert_eq!(book.spread(), Some(2));
    assert_eq!(book.midpoint(), Some(10000.0));
}

#[test]
fn cancelling_the_best_moves_the_top() {
    let mut book = OrderBook::new();
    book.add(1, Side::Buy, 9999, 500);
    book.add(2, Side::Buy, 9998, 900);
    assert!(book.cancel(1));
    assert_eq!(book.best_bid(), Some(9998));
    assert!(!book.cancel(99));
    assert_eq!(book.best_bid(), Some(9998));
}

#[test]
fn depth_aggregates_at_a_price() {
    let mut book = OrderBook::new();
    book.add(1, Side::Sell, 10001, 300);
    book.add(2, Side::Sell, 10001, 200);
    assert_eq!(book.depth(Side::Sell, 10001), 500);
    book.cancel(1);
    assert_eq!(book.depth(Side::Sell, 10001), 200);
}

#[test]
fn time_priority_is_arrival_order() {
    let mut book = OrderBook::new();
    book.add(1, Side::Buy, 9999, 100);
    book.add(2, Side::Buy, 9999, 100);
    book.add(3, Side::Buy, 9999, 100);
    assert_eq!(book.level_ids(Side::Buy, 9999), vec![1, 2, 3]);
}

#[test]
fn empty_side_has_no_spread() {
    let mut book = OrderBook::new();
    book.add(1, Side::Buy, 9999, 100);
    assert_eq!(book.best_ask(), None);
    assert_eq!(book.spread(), None);
    assert_eq!(book.midpoint(), None);
}
