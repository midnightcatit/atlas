"""Tests for lab 55: the reasoning method."""

from estimate import (
    DAYS_PER_YEAR,
    SECONDS_PER_DAY,
    peak_qps,
    qps,
    read_to_write,
    servers_for,
    storage_bytes,
)


def test_qps_from_daily_users():
    assert abs(qps(1_000_000, 10) - 115.74) < 0.01
    assert abs(qps(86_400, 1) - 1.0) < 1e-9


def test_a_peak_multiplier_raises_the_rate():
    assert peak_qps(100, 3) == 300


def test_storage_grows_with_the_write_rate_and_the_horizon():
    bytes_10y = storage_bytes(100e6, 500, 10)
    assert abs(bytes_10y - 1.825e14) < 1e6
    # Linear in the horizon: one year is a tenth of ten.
    assert abs(storage_bytes(100e6, 500, 1) * 10 - bytes_10y) < 1e6


def test_servers_round_up_and_never_hit_zero():
    assert servers_for(10_000, 2_000) == 5
    assert servers_for(10_001, 2_000) == 6
    assert servers_for(0, 2_000) == 1


def test_read_to_write_ratio():
    assert read_to_write(100, 1) == 100


def test_calendar_constants():
    assert SECONDS_PER_DAY == 86400
    assert DAYS_PER_YEAR == 365
