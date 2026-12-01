"""Lab 26: a sampler and an amplitude modulation chain, in Python.

A radio link starts by turning a continuous signal into samples and ends by turning
samples back into a signal. This lab does the plainest version: sample a sine,
modulate a message onto a carrier by moving its amplitude, and recover the message by
mixing the signal back down and smoothing off the carrier. The math is the point, so
the tests pin the samples and the recovered envelope, not a print.
"""

from __future__ import annotations

import math

SPEED_OF_LIGHT = 299_792_458.0


def sample_sine(freq: float, rate: float, count: int) -> list[float]:
    """Sample a sine of ``freq`` hertz at ``rate`` samples per second for ``count`` samples."""
    return [math.sin(2.0 * math.pi * freq * (n / rate)) for n in range(count)]


def wavelength(freq: float) -> float:
    """The wavelength in metres of a wave at ``freq`` hertz."""
    return SPEED_OF_LIGHT / freq


def am_modulate(message: list[float], carrier: float, rate: float, depth: float) -> list[float]:
    """Amplitude modulate a message onto a carrier: amplitude becomes ``1 + depth * m``."""
    return [
        (1.0 + depth * m) * math.cos(2.0 * math.pi * carrier * (n / rate))
        for n, m in enumerate(message)
    ]


def am_demodulate(signal: list[float], carrier: float, rate: float, depth: float) -> list[float]:
    """Recover a message by coherent detection: mix down, average a centered carrier
    period to drop the doubled term, then undo the ``1 + depth * m`` scaling."""
    assert depth != 0.0, 'depth must be non-zero to undo the scaling'
    period = max(1, round(rate / carrier))
    half = period // 2
    n = len(signal)
    out: list[float] = []
    for i in range(n):
        start = max(0, i - half)
        end = min(n - 1, start + period - 1)
        acc = 0.0
        for j in range(start, end + 1):
            acc += signal[j] * math.cos(2.0 * math.pi * carrier * (j / rate))
        count = end - start + 1
        mixed = acc / count  # about (1 + depth * m) / 2
        out.append((2.0 * mixed - 1.0) / depth)
    return out


def bits_per_symbol(order: int) -> int:
    """How many bits one symbol carries for a constellation of ``order`` points."""
    assert order > 0 and (order & (order - 1)) == 0, 'the order must be a power of two'
    return order.bit_length() - 1
