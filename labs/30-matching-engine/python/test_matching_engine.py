"""The engine checked against the rules it promises: price priority, time priority,
the resting price, and partial fills."""

from matching_engine import MatchingEngine


def test_trade_prints_at_the_resting_price():
    eng = MatchingEngine()
    eng.limit(1, "sell", 10001, 300)
    trades = eng.limit(2, "buy", 10005, 300)
    assert len(trades) == 1
    # The incoming buyer was willing to pay 10005 but pays the resting 10001.
    assert trades[0].price == 10001
    assert trades[0].qty == 300
    assert eng.best_ask() is None


def test_time_priority_within_a_price():
    eng = MatchingEngine()
    eng.limit(1, "sell", 10001, 100)
    eng.limit(2, "sell", 10001, 100)
    trades = eng.limit(3, "buy", 10001, 100)
    # The earlier resting order (id 1) fills first.
    assert [t.resting_id for t in trades] == [1]


def test_price_priority_across_levels():
    eng = MatchingEngine()
    eng.limit(1, "sell", 10002, 500)
    eng.limit(2, "sell", 10001, 300)
    trades = eng.limit(3, "buy", 10002, 400)
    # The better ask (10001) fills before the 10002 level.
    assert [(t.price, t.qty) for t in trades] == [(10001, 300), (10002, 100)]


def test_partial_fill_leaves_a_remainder_resting():
    eng = MatchingEngine()
    eng.limit(1, "sell", 10001, 300)
    eng.limit(2, "sell", 10002, 800)
    trades = eng.limit(3, "buy", 10002, 1200)
    assert sum(t.qty for t in trades) == 1100
    # 100 shares could not fill and rest as a bid at the limit price.
    assert eng.depth("buy", 10002) == 100
    assert eng.best_bid() == 10002


def test_a_non_marketable_order_rests():
    eng = MatchingEngine()
    eng.limit(1, "sell", 10005, 300)
    trades = eng.limit(2, "buy", 10000, 200)
    assert trades == []
    assert eng.best_bid() == 10000
    assert eng.best_ask() == 10005
