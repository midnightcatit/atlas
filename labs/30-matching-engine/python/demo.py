"""Rest some orders, cross them, and print the trades the engine produces."""

from matching_engine import MatchingEngine


def main() -> None:
    eng = MatchingEngine()
    eng.limit(1, "sell", 10001, 300)
    eng.limit(2, "sell", 10002, 800)
    eng.limit(3, "sell", 10003, 1200)
    print(f"Best ask before: {eng.best_ask()}")

    print("\nIncoming buy 1000 at 10002")
    for t in eng.limit(4, "buy", 10002, 1000):
        print(f"  resting {t.resting_id} filled {t.qty} at {t.price}")

    print(f"\nBest ask after: {eng.best_ask()}")
    print(f"Depth at 10003: {eng.depth('sell', 10003)}")

    print("\nIncoming sell 500 at 9999 (crosses the book's bids, if any)")
    trades = eng.limit(5, "sell", 9999, 500)
    if not trades:
        print("  no bids to hit, order rests")
    print(f"  best ask now: {eng.best_ask()}")


if __name__ == "__main__":
    main()
