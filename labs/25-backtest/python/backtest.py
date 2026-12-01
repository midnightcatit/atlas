"""Lab 25: backtesting, execution, and risk systems, in Python.

A backtest is a rehearsal that has to be as hard as the show. This lab builds the
loop: a moving-average signal that uses only past data, a backtest that charges a
fee and slippage on every trade, a position limit that caps exposure, and the
drawdown of the resulting equity curve.
"""

from __future__ import annotations

from dataclasses import dataclass


def sma(prices: list[float], window: int) -> list[float | None]:
    """Simple moving average. Entry i is None until there are `window` past prices."""
    out: list[float | None] = [None] * len(prices)
    for i in range(window - 1, len(prices)):
        out[i] = sum(prices[i - window + 1 : i + 1]) / window
    return out


def signals(prices: list[float], window: int) -> list[int]:
    """Long (1) when the price is above its moving average, flat (0) otherwise.

    The signal at index i uses only prices up to and including i, so nothing here
    can see the future. This is the property the no-look-ahead test pins.
    """
    ma = sma(prices, window)
    return [1 if (ma[i] is not None and prices[i] > ma[i]) else 0 for i in range(len(prices))]


@dataclass
class BacktestResult:
    curve: list[float]
    trades: list[tuple[int, int, float]]
    positions: list[int]


def backtest(
    prices: list[float],
    window: int = 5,
    fee: float = 0.0005,
    slippage: float = 0.0005,
    position_limit: int = 1,
    initial: float = 1000.0,
) -> BacktestResult:
    """Replay the signal with costs and a position cap.

    At each step the existing position is marked to market over the last interval,
    then the position is moved to the target the signal at the previous step set,
    paying fee plus slippage on the change. The trade at step t uses the signal
    from t-1, which was known before t, so there is no look-ahead.
    """
    sig = signals(prices, window)
    position = 0
    equity = initial
    curve = [equity]
    trades: list[tuple[int, int, float]] = []
    positions = [position]
    for t in range(1, len(prices)):
        equity += position * (prices[t] - prices[t - 1])
        target = position_limit * sig[t - 1]
        delta = target - position
        if delta != 0:
            equity -= abs(delta) * (fee + slippage) * prices[t]
            trades.append((t, delta, prices[t]))
        position = target
        curve.append(equity)
        positions.append(position)
    return BacktestResult(curve, trades, positions)


def max_drawdown(curve: list[float]) -> float:
    """The largest fall from a running peak to a later value, as a fraction of the peak."""
    peak = curve[0]
    worst = 0.0
    for v in curve:
        peak = max(peak, v)
        if peak > 0:
            worst = max(worst, (peak - v) / peak)
    return worst
