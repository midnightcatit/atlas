"""Each layer checked against the one below it, and the adder checked against
Python's own integer arithmetic."""

from gates import (
    AND,
    NOT,
    OR,
    XOR,
    Machine,
    Register8,
    from_bits,
    full_adder,
    mux,
    nand,
    ripple_add,
    to_bits,
)


def test_nand_is_the_only_primitive():
    for a in (False, True):
        for b in (False, True):
            assert nand(a, b) == (not (a and b))


def test_built_gates_match_the_language_operators():
    for a in (False, True):
        for b in (False, True):
            assert NOT(a) == (not a)
            assert AND(a, b) == (a and b)
            assert OR(a, b) == (a or b)
            assert XOR(a, b) == (a != b)


def test_mux_selects_the_right_input():
    for a in (False, True):
        for b in (False, True):
            assert mux(False, a, b) == a
            assert mux(True, a, b) == b


def test_full_adder_matches_bit_addition():
    for a in (False, True):
        for b in (False, True):
            for cin in (False, True):
                s, cout = full_adder(a, b, cin)
                total = int(a) + int(b) + int(cin)
                assert s == bool(total & 1)
                assert cout == (total >= 2)


def test_ripple_adder_matches_integer_addition():
    for x in range(256):
        for y in range(256):
            bits, carry = ripple_add(to_bits(x, 8), to_bits(y, 8))
            assert from_bits(bits) + (int(carry) << 8) == x + y


def test_register_holds_a_byte_between_ticks():
    reg = Register8()
    assert reg.tick(0xAB) == 0xAB
    assert reg.value() == 0xAB
    assert reg.tick(0x12) == 0x12


def test_machine_runs_a_program_to_halt():
    m = Machine()
    m.run([("load", 5), ("add", 3), ("xor", 6), ("sub", 1), ("halt",)])
    assert m.acc == 13
    assert m.halted
