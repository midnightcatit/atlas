"""Assemble a program by hand, run it, and check the result, alongside an
encode/decode round-trip."""

from isa import Machine, decode, encode


def asm(insns: list[tuple]) -> list[int]:
    return [encode(i) for i in insns]


def test_encode_and_decode_round_trip():
    program = [
        ('loadimm', 0, 42),
        ('add', 1, 2, 3),
        ('sub', 4, 5, 6),
        ('load', 7, 1, -8),
        ('store', 3, 2, 100),
        ('beq', 0, 1, -3),
        ('bne', 0, 1, 7),
        ('jmp', 12),
        ('halt',),
    ]
    for insn in program:
        assert decode(encode(insn)) == insn


def test_immediate_sign_extends():
    neg = ('loadimm', 0, -1)
    assert decode(encode(neg)) == neg
    m = Machine()
    m.run(asm([neg, ('halt',)]))
    assert m.reg(0) == -1


def test_loop_sums_one_to_ten():
    program = asm(
        [
            ('loadimm', 0, 0),
            ('loadimm', 1, 10),
            ('add', 0, 0, 1),
            ('loadimm', 2, 1),
            ('sub', 1, 1, 2),
            ('loadimm', 3, 0),
            ('bne', 1, 3, -4),
            ('halt',),
        ]
    )
    m = Machine()
    m.run(program)
    assert m.reg(0) == 55


def test_store_then_load_round_trips_through_memory():
    program = asm(
        [
            ('loadimm', 0, 42),
            ('loadimm', 1, 5),
            ('store', 0, 1, 0),
            ('load', 2, 1, 0),
            ('halt',),
        ]
    )
    m = Machine()
    m.run(program)
    assert m.reg(2) == 42
    assert m.mem[5] == 42


def test_conditional_branch_skips_a_store():
    program = asm(
        [
            ('loadimm', 0, 1),
            ('loadimm', 1, 2),
            ('beq', 0, 1, 2),
            ('loadimm', 2, 9),
            ('store', 2, 0, -1),
            ('halt',),
        ]
    )
    m = Machine()
    m.run(program)
    assert m.mem[0] == 9
