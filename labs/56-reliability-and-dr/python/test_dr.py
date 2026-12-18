"""Pin the RPO, the RTO, the series and parallel availability, and the annual downtime
to known numbers, so the reliability arithmetic is checked and not asserted."""

from dr import (
    Strategy,
    annual_downtime_minutes,
    availability_parallel,
    availability_series,
)


def make(lag):
    return Strategy('s', backup_interval_min=60, detect_min=1, failover_min=2, redirect_min=3, replication_lag_min=lag)


def test_rpo_is_the_newest_copy():
    assert make(None).rpo() == 60  # no replica: the backup is the newest copy
    assert make(0).rpo() == 0  # synchronous replica: nothing is lost
    assert make(5).rpo() == 5  # async replica five minutes behind
    assert make(90).rpo() == 60  # replica behind the backup: the backup wins


def test_rto_is_the_sum_of_the_stages():
    assert make(None).rto() == 6  # 1 + 2 + 3


def test_series_availability_multiplies():
    assert abs(availability_series([0.999, 0.999]) - 0.998001) < 1e-12
    # Five nines-of-three in a row are worse than any one of them.
    assert availability_series([0.999] * 5) < 0.999


def test_parallel_availability_of_redundant_copies():
    assert abs(availability_parallel([0.99, 0.99]) - 0.9999) < 1e-12
    assert abs(availability_parallel([0.999, 0.999]) - 0.999999) < 1e-12


def test_annual_downtime_for_a_target():
    minutes = annual_downtime_minutes(0.999)
    assert abs(minutes - 525.6) < 0.1  # about 8 h 46 min
