"""Pin the availability arithmetic and the light-speed floor to values worked
out by hand, so both are checked and not just printed."""

from availability import (
    availability_correlated,
    availability_independent,
    downtime_minutes_per_year,
    round_trip_ms,
)


def test_one_zone_is_its_own_availability():
    assert abs(availability_independent(0.999, 1) - 0.999) < 1e-12


def test_two_independent_zones_square_the_downtime():
    # 1 - (1 - 0.999)^2 = 1 - 0.001^2 = 0.999999
    assert abs(availability_independent(0.999, 2) - 0.999999) < 1e-12


def test_three_99_percent_zones_beat_three_999_percent_zones_at_one():
    # 1 - 0.01^3 = 0.999999, the same as two nines-of-nine zones.
    assert abs(availability_independent(0.99, 3) - 0.999999) < 1e-12


def test_downtime_of_three_nines_is_about_nine_hours():
    # 0.001 of a year is 525.6 minutes, about eight hours and forty-six minutes.
    assert abs(downtime_minutes_per_year(0.999) - 525.6) < 1e-9


def test_a_shared_failure_caps_the_benefit_of_redundancy():
    independent = availability_independent(0.999, 3)
    correlated = availability_correlated(0.999, 3, 0.001)
    assert correlated < independent
    # 1 - (0.001 + 0.999 * 0.001^3) = 0.998999999001
    assert abs(correlated - 0.998999999001) < 1e-12


def test_round_trip_is_the_speed_of_light_in_fibre():
    assert abs(round_trip_ms(3000) - 30.0) < 1e-9
    assert abs(round_trip_ms(100) - 1.0) < 1e-9
