"""Each layer checked against arithmetic it can be compared with directly."""

from numbers import (
    add_overflow,
    cla_add,
    eq,
    from_fixed,
    mul_shift_add,
    negate,
    ripple_add,
    sign_extend,
    signed_lt,
    to_fixed,
)


def test_sign_extend_reads_signed_values():
    assert sign_extend(0x7F, 8) == 127
    assert sign_extend(0x80, 8) == -128
    assert sign_extend(0xFF, 8) == -1


def test_negate_is_the_additive_inverse():
    for x in range(256):
        n = negate(x, 8)
        assert (x + n) & 0xFF == 0
        if x == 128:
            assert n == 128


def test_overflow_matches_true_overflow():
    for a in range(256):
        for b in range(256):
            true_sum = sign_extend(a, 8) + sign_extend(b, 8)
            overflows = not -128 <= true_sum <= 127
            assert add_overflow(a, b, 8) == overflows


def test_fixed_point_round_trips_within_resolution():
    for raw in range(-2000, 2000):
        assert to_fixed(from_fixed(raw, 8), 8) == raw
    assert to_fixed(0.001, 8) == 0
    assert to_fixed(0.004, 8) == 1


def test_both_adders_agree_with_integer_add():
    for a in range(0, 1024, 7):
        for b in range(0, 1024, 11):
            sr, cr = ripple_add(a, b, 12)
            sc, cc = cla_add(a, b, 12)
            assert sr == sc
            assert cr == cc
            assert (a + b) & 0xFFF == sr
            assert (a + b >= 4096) == cr


def test_comparator_orders_signed_values():
    assert eq(5, 5, 8)
    assert not eq(5, 6, 8)
    assert signed_lt(0xFF, 0x00, 8)  # -1 < 0
    assert not signed_lt(0x01, 0x00, 8)


def test_multiplier_matches_integer_multiply():
    for a in (0, 1, 7, 255, 1000, 65535):
        for b in (0, 1, 3, 255, 4096, 65535):
            assert mul_shift_add(a, b) == a * b
