"""Lab 21: probability and stochastic processes, in Python.

A price is a draw from a distribution you never see. This lab builds the pieces a
simulation needs: a reproducible random source, a way to turn uniform draws into
normal ones, a random walk, a geometric Brownian motion path, and a Monte Carlo
estimate of an option payoff that can be checked against a closed-form value.
"""

from __future__ import annotations

import math


def make_rng(seed: int) -> object:
    """A small 32-bit linear congruential generator, seeded, for reproducible runs.

    Returns a callable that yields the next uniform draw in [0, 1). It is not
    cryptographic and not high quality, which is fine: the point is that the same
    seed gives the same run on every machine.
    """
    state = seed & 0xFFFFFFFF

    def next_uniform() -> float:
        nonlocal state
        state = (1664525 * state + 1013904223) & 0xFFFFFFFF
        return state / 4294967296.0

    return next_uniform


def normal_pair(rng) -> tuple[float, float]:
    """Two independent standard normal draws from two uniforms, by Box-Muller."""
    u1 = max(rng(), 1e-12)
    u2 = rng()
    r = math.sqrt(-2.0 * math.log(u1))
    theta = 2.0 * math.pi * u2
    return r * math.cos(theta), r * math.sin(theta)


def normal(rng) -> float:
    """One standard normal draw."""
    return normal_pair(rng)[0]


def random_walk(rng, steps: int) -> list[int]:
    """A +1/-1 random walk: the position after each step, starting at zero."""
    walk = [0]
    for _ in range(steps):
        step = 1 if rng() < 0.5 else -1
        walk.append(walk[-1] + step)
    return walk


def gbm_terminal(rng, s0: float, mu: float, sigma: float, t: float) -> float:
    """One terminal price under geometric Brownian motion.

    The exact solution is S_T = S0 * exp((mu - sigma^2/2) t + sigma sqrt(t) Z),
    which is used directly rather than stepping the path, so there is no
    discretization error to confuse the test.
    """
    z = normal(rng)
    return s0 * math.exp((mu - 0.5 * sigma * sigma) * t + sigma * math.sqrt(t) * z)


def _erf(x: float) -> float:
    """Abramowitz and Stegun 7.1.26, accurate to about 1.5e-7, enough for a test."""
    sign = 1.0 if x >= 0 else -1.0
    ax = abs(x)
    t = 1.0 / (1.0 + 0.3275911 * ax)
    y = 1.0 - (
        ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592)
        * t
        * math.exp(-ax * ax)
    )
    return sign * y


def _phi(x: float) -> float:
    """Standard normal cumulative distribution."""
    return 0.5 * (1.0 + _erf(x / math.sqrt(2.0)))


def black_scholes_call(s0: float, k: float, r: float, sigma: float, t: float) -> float:
    """The closed-form European call price under geometric Brownian motion."""
    d1 = (math.log(s0 / k) + (r + 0.5 * sigma * sigma) * t) / (sigma * math.sqrt(t))
    d2 = d1 - sigma * math.sqrt(t)
    return s0 * _phi(d1) - k * math.exp(-r * t) * _phi(d2)


def monte_carlo_call(rng, s0: float, k: float, r: float, sigma: float, t: float, paths: int) -> float:
    """Average discounted call payoff over many simulated terminal prices."""
    total = 0.0
    for _ in range(paths):
        s_t = gbm_terminal(rng, s0, r, sigma, t)
        total += max(s_t - k, 0.0)
    return total / paths * math.exp(-r * t)
