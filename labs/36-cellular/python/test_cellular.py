"""Pin the propagation arithmetic, the round trip to its terms, the handover to a
plausible range, and the shorter slot to a lower round trip."""

from cellular import (
    Handover,
    interruption_us,
    lte_budget,
    nr_budget,
    propagation_us,
    round_trip_us,
)


def close(a: float, b: float, tol: float) -> bool:
    return abs(a - b) <= tol


def test_propagation_is_the_speed_of_light():
    assert close(propagation_us(1.0), 3.3356, 1e-6)
    assert close(propagation_us(0.0), 0.0, 1e-9)
    assert close(propagation_us(300.0), 1000.68, 1e-3)


def test_the_round_trip_is_the_sum_of_its_terms():
    expected = 2.0 * 3.3356 + 1_500.0 + 2_000.0 + 8_000.0 + 5_000.0 + 6_000.0
    assert close(round_trip_us(lte_budget(), 1.0), expected, 1e-6)


def test_an_lte_round_trip_lands_in_a_plausible_range():
    ms = round_trip_us(lte_budget(), 1.0) / 1000.0
    assert 20.0 < ms < 40.0, ms


def test_a_shorter_slot_lowers_the_round_trip():
    assert round_trip_us(nr_budget(), 1.0) < round_trip_us(lte_budget(), 1.0)


def test_distance_barely_moves_the_round_trip_over_a_cell():
    near = round_trip_us(lte_budget(), 0.1)
    far = round_trip_us(lte_budget(), 10.0)
    assert far - near < 100.0, far - near


def test_the_handover_interruption_is_the_sum_and_in_range():
    handover = Handover(measure_us=10_000, signalling_us=15_000, reconfig_us=5_000, rach_us=10_000)
    us = interruption_us(handover)
    assert us == 40_000
    assert 20_000 <= us <= 60_000, us
