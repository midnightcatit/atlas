"""The loop checked against the properties that keep a backtest honest."""

import math

from backtest import backtest, max_drawdown, signals, sma


def test_sma_is_none_until_the_window_fills():
    ma = sma([1.0, 2.0, 3.0, 4.0], 3)
    assert ma[0] is None
    assert ma[1] is None
    assert ma[2] == 2.0
    assert ma[3] == 3.0


def test_signal_has_no_look_ahead():
    base = [100 + 10 * math.sin(i / 2.0) for i in range(40)]
    changed = base[:]
    # Change only the last few prices.
    for i in range(35, 40):
        changed[i] = 500.0
    s_base = signals(base, 5)
    s_changed = signals(changed, 5)
    # Signals up to the first changed index must be identical.
    assert s_base[:35] == s_changed[:35]


def test_costs_reduce_the_result():
    prices = [100 + 10 * math.sin(i / 2.0) for i in range(200)]
    free = backtest(prices, fee=0.0, slippage=0.0)
    costly = backtest(prices, fee=0.001, slippage=0.001)
    assert costly.curve[-1] < free.curve[-1]
    assert len(costly.trades) > 0


def test_position_limit_caps_exposure():
    prices = [100 + i for i in range(100)]  # a steady rise, so the signal stays long
    res = backtest(prices, position_limit=2)
    assert max(abs(p) for p in res.positions) <= 2
    small = backtest(prices, position_limit=1)
    assert max(abs(p) for p in small.positions) <= 1
    # On a rising series, the larger cap earns more.
    assert res.curve[-1] > small.curve[-1]


def test_max_drawdown_on_a_known_curve():
    assert abs(max_drawdown([100.0, 120.0, 90.0, 110.0]) - 0.25) < 1e-12


def test_curve_length_matches_prices():
    prices = [100 + i for i in range(50)]
    res = backtest(prices)
    assert len(res.curve) == len(prices)
    assert res.curve[0] == 1000.0
