//! The engine checked against the rules it promises: price priority, time priority,
//! the resting price, and partial fills.

use matchengine::{MatchingEngine, Side};

#[test]
fn trade_prints_at_the_resting_price() {
    let mut eng = MatchingEngine::new();
    eng.limit(1, Side::Sell, 10001, 300);
    let trades = eng.limit(2, Side::Buy, 10005, 300);
    assert_eq!(trades.len(), 1);
    // The incoming buyer was willing to pay 10005 but pays the resting 10001.
    assert_eq!(trades[0].price, 10001);
    assert_eq!(trades[0].qty, 300);
    assert_eq!(eng.best_ask(), None);
}

#[test]
fn time_priority_within_a_price() {
    let mut eng = MatchingEngine::new();
    eng.limit(1, Side::Sell, 10001, 100);
    eng.limit(2, Side::Sell, 10001, 100);
    let trades = eng.limit(3, Side::Buy, 10001, 100);
    // The earlier resting order (id 1) fills first.
    assert_eq!(trades.iter().map(|t| t.resting_id).collect::<Vec<_>>(), vec![1]);
}

#[test]
fn price_priority_across_levels() {
    let mut eng = MatchingEngine::new();
    eng.limit(1, Side::Sell, 10002, 500);
    eng.limit(2, Side::Sell, 10001, 300);
    let trades = eng.limit(3, Side::Buy, 10002, 400);
    // The better ask (10001) fills before the 10002 level.
    assert_eq!(
        trades.iter().map(|t| (t.price, t.qty)).collect::<Vec<_>>(),
        vec![(10001, 300), (10002, 100)]
    );
}

#[test]
fn partial_fill_leaves_a_remainder_resting() {
    let mut eng = MatchingEngine::new();
    eng.limit(1, Side::Sell, 10001, 300);
    eng.limit(2, Side::Sell, 10002, 800);
    let trades = eng.limit(3, Side::Buy, 10002, 1200);
    assert_eq!(trades.iter().map(|t| t.qty).sum::<u64>(), 1100);
    // 100 shares could not fill and rest as a bid at the limit price.
    assert_eq!(eng.depth(Side::Buy, 10002), 100);
    assert_eq!(eng.best_bid(), Some(10002));
}

#[test]
fn a_non_marketable_order_rests() {
    let mut eng = MatchingEngine::new();
    eng.limit(1, Side::Sell, 10005, 300);
    let trades = eng.limit(2, Side::Buy, 10000, 200);
    assert!(trades.is_empty());
    assert_eq!(eng.best_bid(), Some(10000));
    assert_eq!(eng.best_ask(), Some(10005));
}
