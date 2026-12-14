"""Tests for lab 53: the trade-offs."""

from tradeoffs import (
    MINUTES_PER_YEAR,
    cap_choice,
    downtime_minutes,
    expected_lost_writes,
    pacelc,
    write_latency_ms,
)


def test_cap_choice_names_the_property_given_up():
    assert cap_choice("CA") == "P"
    assert cap_choice("CP") == "A"
    assert cap_choice("AP") == "C"
    # Order and case do not matter.
    assert cap_choice("ac") == "P"


def test_cap_choice_rejects_bad_input():
    try:
        cap_choice("C")
    except ValueError:
        pass
    else:
        raise AssertionError("expected ValueError for a single property")


def test_pacelc_combines_the_two_choices():
    assert pacelc("PA", "EL") == "PA/EL"
    assert pacelc("PC", "EC") == "PC/EC"
    assert pacelc("pa", "ec") == "PA/EC"


def test_nines_become_minutes_down():
    assert abs(downtime_minutes(3) - 525.6) < 1e-6
    assert abs(downtime_minutes(5) - 5.256) < 1e-6
    assert downtime_minutes(3) > 90 * downtime_minutes(5)


def test_durability_nines_bound_lost_writes():
    assert abs(expected_lost_writes(6, 1e9) - 1000.0) < 1e-6


def test_strong_consistency_pays_the_round_trip():
    assert write_latency_ms(1.0, 50.0, True) == 51.0
    assert write_latency_ms(1.0, 50.0, False) == 1.0


def test_minutes_per_year_is_the_calendar():
    assert MINUTES_PER_YEAR == 525600
