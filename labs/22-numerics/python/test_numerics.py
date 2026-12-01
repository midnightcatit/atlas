"""Each layer checked against a value it can be compared with directly."""

import math

from numerics import (
    bisection,
    kahan_sum,
    machine_epsilon,
    naive_cos_ratio,
    newton,
    plain_sum,
    stable_cos_ratio,
    ulp,
)


def test_machine_epsilon_is_two_to_the_minus_52():
    assert machine_epsilon() == 2.0**-52


def test_ulp_scales_with_magnitude():
    assert ulp(1.0) == 2.0**-52
    # 1024 is 2^10, so its spacing is 2^(10-52).
    assert ulp(1024.0) == 2.0**-42


def test_naive_cancellation_fails_and_stable_holds():
    x = 1e-8
    assert abs(naive_cos_ratio(x) - 0.5) > 0.05
    assert abs(stable_cos_ratio(x) - 0.5) < 1e-12
    # A form of x so small the naive ratio returns exactly zero.
    assert naive_cos_ratio(1e-12) == 0.0


def test_kahan_recovers_what_plain_sum_drops():
    values = [1.0] + [1e-16] * 1000
    naive = plain_sum(values)
    comp = kahan_sum(values)
    assert naive == 1.0
    assert comp > 1.0
    assert abs(comp - (1.0 + 1e-13)) < 1e-15


def test_bisection_and_newton_agree_on_a_root():
    f = lambda x: x * x - 2.0
    df = lambda x: 2.0 * x
    root_b, steps_b = bisection(f, 1.0, 2.0)
    root_n, steps_n = newton(f, df, 1.0)
    assert abs(root_b - math.sqrt(2.0)) < 1e-9
    assert abs(root_n - math.sqrt(2.0)) < 1e-9
    # Newton converges far faster near a simple root.
    assert steps_n < steps_b
