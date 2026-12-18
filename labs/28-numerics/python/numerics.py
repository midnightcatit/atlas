"""Lab 22: numerical methods and floating point, in Python.

Two formulas that are equal on paper are not equal in binary. This lab measures
machine epsilon and the unit in the last place, shows catastrophic cancellation
and its fix, shows why a plain sum loses small terms and Kahan summation does not,
and finds a root by bisection and by Newton so the two convergence rates can be
compared.
"""

from __future__ import annotations

import math


def machine_epsilon() -> float:
    """The gap between 1.0 and the next representable double, found by halving."""
    e = 1.0
    while 1.0 + e / 2.0 != 1.0:
        e /= 2.0
    return e


def ulp(x: float) -> float:
    """The unit in the last place: the spacing of doubles near x."""
    _, exp = math.frexp(x)
    return math.ldexp(1.0, exp - 53)


def naive_cos_ratio(x: float) -> float:
    """The naive (1 - cos x) / x^2, which cancels for small x."""
    return (1.0 - math.cos(x)) / (x * x)


def stable_cos_ratio(x: float) -> float:
    """The half-angle form 2 sin^2(x/2) / x^2, which has no cancellation."""
    h = math.sin(x / 2.0) / (x / 2.0)
    return 0.5 * h * h


def kahan_sum(values) -> float:
    """A compensated sum, whose error does not grow with the number of terms."""
    total = 0.0
    comp = 0.0
    for v in values:
        y = v - comp
        t = total + y
        comp = (t - total) - y
        total = t
    return total


def plain_sum(values) -> float:
    """An uncompensated left-to-right sum.

    Python's built-in sum() has used compensated summation since 3.12, so this is
    written out to show what an ordinary running total does: it drops every term
    that falls below the spacing of the running total.
    """
    total = 0.0
    for v in values:
        total += v
    return total


def bisection(f, a: float, b: float, tol: float = 1e-15) -> tuple[float, int]:
    """Halve a bracketed sign change until the interval is small. Returns (root, steps)."""
    fa = f(a)
    steps = 0
    while b - a > tol:
        mid = 0.5 * (a + b)
        fm = f(mid)
        if fa * fm <= 0.0:
            b = mid
        else:
            a, fa = mid, fm
        steps += 1
    return 0.5 * (a + b), steps


def newton(f, df, x0: float, tol: float = 1e-15, max_iters: int = 100) -> tuple[float, int]:
    """Newton's method. Returns (root, steps). Can fail on a bad start, so it is capped."""
    x = x0
    for i in range(max_iters):
        fx = f(x)
        if abs(fx) < tol:
            return x, i
        x = x - fx / df(x)
    return x, max_iters
