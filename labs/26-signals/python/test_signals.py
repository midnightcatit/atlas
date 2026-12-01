"""Pin the sampler to the math at known phases, the modulator to the envelope it
should produce, and the demodulator to recover the message within a tolerance."""

import math

from signals import (
    SPEED_OF_LIGHT,
    am_demodulate,
    am_modulate,
    bits_per_symbol,
    sample_sine,
    wavelength,
)


def close(a: float, b: float, tol: float) -> bool:
    return abs(a - b) <= tol


def test_the_sampler_matches_the_sine_at_known_phases():
    s = sample_sine(1.0, 4.0, 4)
    assert close(s[0], 0.0, 1e-9)
    assert close(s[1], 1.0, 1e-9)
    assert close(s[2], 0.0, 1e-9)
    assert close(s[3], -1.0, 1e-9)


def test_the_wavelength_matches_the_speed_of_light():
    assert close(wavelength(2.4e9), SPEED_OF_LIGHT / 2.4e9, 1e-9)
    assert close(wavelength(2.4e9), 0.124, 0.001)


def test_a_zero_message_leaves_the_plain_carrier():
    rate, carrier, depth = 8000.0, 500.0, 0.9
    signal = am_modulate([0.0] * 64, carrier, rate, depth)
    for n, x in enumerate(signal):
        expected = math.cos(2.0 * math.pi * carrier * (n / rate))
        assert close(x, expected, 1e-9)


def test_a_constant_message_shows_up_in_the_envelope():
    rate, carrier, depth = 8000.0, 500.0, 0.8
    signal = am_modulate([0.5] * 800, carrier, rate, depth)
    recovered = am_demodulate(signal, carrier, rate, depth)
    for m in recovered[16:len(recovered) - 16]:
        assert close(m, 0.5, 0.02), f'recovered {m}'


def test_a_sine_message_is_recovered_within_tolerance():
    rate, carrier, depth, count = 8000.0, 500.0, 0.9, 800
    message = [math.sin(2.0 * math.pi * 100.0 * (n / rate)) for n in range(count)]
    signal = am_modulate(message, carrier, rate, depth)
    recovered = am_demodulate(signal, carrier, rate, depth)
    worst = max(abs(recovered[n] - message[n]) for n in range(16, count - 16))
    assert worst < 0.2, f'worst error {worst}'


def test_the_symbol_count_sets_the_bits_per_symbol():
    assert bits_per_symbol(2) == 1
    assert bits_per_symbol(4) == 2
    assert bits_per_symbol(16) == 4
    assert bits_per_symbol(256) == 8
