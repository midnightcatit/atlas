"""Each layer checked against the one below it, and the minimiser checked against
the truth table for every three-input function."""

from bitlogic import (
    decoder,
    evaluate,
    expression,
    lut,
    minimize,
    minterms_of,
    mux,
)


def test_decoder_is_one_hot():
    for addr in range(8):
        out = decoder(addr, 3)
        assert out.bit_count() == 1
        assert out == 1 << addr


def test_mux_selects_the_addressed_input():
    inputs = [True, False, True, True]
    for sel in range(4):
        assert mux(sel, inputs) == inputs[sel]


def test_a_lookup_table_is_a_mux_over_its_own_contents():
    table = 0b1011_0110
    for i in range(8):
        assert lut(table, i) == bool((table >> i) & 1)


def test_gates_and_a_lookup_agree_on_the_same_function():
    table = 0b1001_0110  # three-input parity
    as_gates = [(m, 0) for m in minterms_of(table, 3)]
    for row in range(8):
        assert evaluate(as_gates, row) == lut(table, row)


def test_minimize_matches_every_three_input_function():
    for table in range(256):
        terms = minimize(minterms_of(table, 3), 3)
        for row in range(8):
            assert evaluate(terms, row) == bool((table >> row) & 1)


def test_minimize_reduces_a_sum_to_single_literals():
    terms = minimize([1, 2, 3], 2)
    assert len(terms) == 2
    assert set(expression(terms, 2).split(" + ")) == {"A", "B"}


def test_dont_cares_never_cover_a_false_row():
    terms = minimize([3], 2, [2])
    assert evaluate(terms, 3)
    assert not evaluate(terms, 1)
    assert not evaluate(terms, 0)
    assert len(terms) == 1
