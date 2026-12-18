"""Each piece checked against something it can be compared with directly."""

import math

from probability import (
    black_scholes_call,
    gbm_terminal,
    make_rng,
    monte_carlo_call,
    normal,
    random_walk,
)


def test_rng_is_deterministic_and_bounded():
    a = make_rng(7)
    b = make_rng(7)
    seq_a = [a() for _ in range(5)]
    seq_b = [b() for _ in range(5)]
    assert seq_a == seq_b
    assert all(0.0 <= x < 1.0 for x in seq_a)
    # A different seed gives a different run.
    c = make_rng(8)
    assert [c() for _ in range(5)] != seq_a


def test_box_muller_is_standard_normal():
    rng = make_rng(12345)
    draws = [normal(rng) for _ in range(200000)]
    mean = sum(draws) / len(draws)
    var = sum((x - mean) ** 2 for x in draws) / len(draws)
    assert abs(mean) < 0.02
    assert abs(var - 1.0) < 0.03


def test_random_walk_spread_grows_like_square_root():
    rng = make_rng(99)
    steps = 400
    walks = 4000
    finals = [random_walk(rng, steps)[-1] for _ in range(walks)]
    mean = sum(finals) / walks
    var = sum((x - mean) ** 2 for x in finals) / walks
    # Each step has variance 1, so the position after n steps has variance n.
    assert abs(mean) < 3.0
    assert abs(var - steps) / steps < 0.15


def test_gbm_terminal_mean_matches_expectation():
    rng = make_rng(2024)
    s0, mu, sigma, t = 100.0, 0.05, 0.2, 1.0
    paths = 50000
    total = 0.0
    for _ in range(paths):
        s = gbm_terminal(rng, s0, mu, sigma, t)
        assert s > 0.0
        total += s
    mc_mean = total / paths
    # E[S_T] = S0 * exp(mu t).
    assert abs(mc_mean - s0 * math.exp(mu * t)) < 0.6


def test_black_scholes_known_value():
    value = black_scholes_call(100.0, 100.0, 0.05, 0.2, 1.0)
    assert abs(value - 10.45) < 0.02


def test_monte_carlo_converges_on_closed_form():
    rng = make_rng(555)
    mc = monte_carlo_call(rng, 100.0, 100.0, 0.05, 0.2, 1.0, 100000)
    bs = black_scholes_call(100.0, 100.0, 0.05, 0.2, 1.0)
    assert abs(mc - bs) < 0.3
