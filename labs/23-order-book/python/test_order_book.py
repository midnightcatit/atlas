"""The book checked against the operations that change it."""

from order_book import OrderBook


def test_best_bid_and_ask_track_the_extremes():
    book = OrderBook()
    book.add(1, "buy", 9999, 500)
    book.add(2, "buy", 9998, 900)
    book.add(3, "sell", 10001, 300)
    book.add(4, "sell", 10002, 800)
    assert book.best_bid() == 9999
    assert book.best_ask() == 10001
    assert book.spread() == 2
    assert book.midpoint() == 10000.0


def test_cancelling_the_best_moves_the_top():
    book = OrderBook()
    book.add(1, "buy", 9999, 500)
    book.add(2, "buy", 9998, 900)
    assert book.cancel(1) is True
    assert book.best_bid() == 9998
    # Cancelling something not in the book reports failure and changes nothing.
    assert book.cancel(99) is False
    assert book.best_bid() == 9998


def test_depth_aggregates_at_a_price():
    book = OrderBook()
    book.add(1, "sell", 10001, 300)
    book.add(2, "sell", 10001, 200)
    assert book.depth("sell", 10001) == 500
    book.cancel(1)
    assert book.depth("sell", 10001) == 200


def test_time_priority_is_arrival_order():
    book = OrderBook()
    book.add(1, "buy", 9999, 100)
    book.add(2, "buy", 9999, 100)
    book.add(3, "buy", 9999, 100)
    ids = [o.id for o in book.level_orders("buy", 9999)]
    assert ids == [1, 2, 3]


def test_empty_side_has_no_spread():
    book = OrderBook()
    book.add(1, "buy", 9999, 100)
    assert book.best_ask() is None
    assert book.spread() is None
    assert book.midpoint() is None
