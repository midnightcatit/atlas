"""Build a small book, print the ladder, cancel the best bid, and show the top move."""

from order_book import OrderBook


def main() -> None:
    book = OrderBook()
    for oid, side, price, qty in [
        (1, "buy", 9999, 500),
        (2, "buy", 9998, 900),
        (3, "buy", 9997, 1500),
        (4, "sell", 10001, 300),
        (5, "sell", 10002, 800),
        (6, "sell", 10003, 1200),
    ]:
        book.add(oid, side, price, qty)

    print("Top of book")
    print(f"  best bid {book.best_bid()} x {book.depth('buy', book.best_bid())}")
    print(f"  best ask {book.best_ask()} x {book.depth('sell', book.best_ask())}")
    print(f"  spread {book.spread()}  midpoint {book.midpoint()}")

    print("\nCancel the order setting the best bid (id 1)")
    book.cancel(1)
    print(f"  best bid is now {book.best_bid()}")

    print("\nCancel a bid that is not in the book")
    print(f"  cancel(99) -> {book.cancel(99)}")


if __name__ == "__main__":
    main()
