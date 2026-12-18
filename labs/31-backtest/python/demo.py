"""Run a backtest with and without costs and print the drag and the drawdown."""

import math

from backtest import backtest, max_drawdown


def main() -> None:
    prices = [100 + 10 * math.sin(i / 2.0) for i in range(240)]

    free = backtest(prices, fee=0.0, slippage=0.0)
    costly = backtest(prices, fee=0.001, slippage=0.001)

    print("Moving-average backtest, 240 steps")
    print(f"  trades:            {len(costly.trades)}")
    print(f"  final, no costs:   {free.curve[-1]:.2f}")
    print(f"  final, with costs: {costly.curve[-1]:.2f}")
    print(f"  cost drag:         {free.curve[-1] - costly.curve[-1]:.2f}")

    print("\nRisk")
    print(f"  max drawdown, no costs:   {max_drawdown(free.curve):.2%}")
    print(f"  max drawdown, with costs: {max_drawdown(costly.curve):.2%}")

    print("\nA position limit caps exposure")
    for limit in (1, 2, 4):
        res = backtest(prices, position_limit=limit, fee=0.001, slippage=0.001)
        peak = max(abs(p) for p in res.positions)
        print(f"  limit {limit}: max position {peak}, final {res.curve[-1]:.2f}")


if __name__ == "__main__":
    main()
