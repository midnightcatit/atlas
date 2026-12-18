"""Lab 03: number systems and arithmetic circuits, in Python.

Bits do not know what they mean. Two's complement, fixed point, and the adder and
multiplier structures are the conventions that turn a pattern into a number.
"""

from __future__ import annotations


def mask(bits: int) -> int:
    """The low `bits` of a value, as a mask."""
    return (1 << bits) - 1


def sign_extend(value: int, bits: int) -> int:
    """Interpret the low `bits` of `value` as a two's complement signed integer."""
    v = value & mask(bits)
    return v - (1 << bits) if v & (1 << (bits - 1)) else v


def negate(value: int, bits: int) -> int:
    """Two's complement negation within `bits`."""
    return (~value + 1) & mask(bits)


def add_overflow(a: int, b: int, bits: int) -> bool:
    """Signed overflow for an add: both operands the same sign, result the other."""
    total = (a + b) & mask(bits)
    sa, sb, ss = sign_extend(a, bits), sign_extend(b, bits), sign_extend(total, bits)
    return (sa >= 0) == (sb >= 0) and (ss >= 0) != (sa >= 0)


def to_fixed(value: float, frac_bits: int) -> int:
    """Pack a real value into a fixed-point integer with `frac_bits` fractional bits."""
    return round(value * (1 << frac_bits))


def from_fixed(raw: int, frac_bits: int) -> float:
    """Unpack a fixed-point integer back to a real value."""
    return raw / (1 << frac_bits)


def ripple_add(a: int, b: int, bits: int) -> tuple[int, bool]:
    """A ripple-carry adder: returns (sum, carry_out)."""
    carry = False
    total = 0
    for i in range(bits):
        ai = (a >> i) & 1
        bi = (b >> i) & 1
        s = ai ^ bi ^ int(carry)
        carry = bool((ai & bi) or (bi & carry) or (ai & carry))
        if s:
            total |= 1 << i
    return total & mask(bits), carry


def cla_add(a: int, b: int, bits: int) -> tuple[int, bool]:
    """A carry-lookahead adder using the generate/propagate recurrence."""
    m = mask(bits)
    generate = a & b & m
    propagate = (a ^ b) & m
    carry = [False] * (bits + 1)
    for i in range(bits):
        gi = (generate >> i) & 1
        pi = (propagate >> i) & 1
        carry[i + 1] = bool(gi or (pi and carry[i]))
    total = 0
    for i in range(bits):
        ai = (a >> i) & 1
        bi = (b >> i) & 1
        if ai ^ bi ^ int(carry[i]):
            total |= 1 << i
    return total & m, carry[bits]


def eq(a: int, b: int, bits: int) -> bool:
    """Equality of two fixed-width values."""
    return (a ^ b) & mask(bits) == 0


def signed_lt(a: int, b: int, bits: int) -> bool:
    """Signed less-than for fixed-width values."""
    return sign_extend(a, bits) < sign_extend(b, bits)


def mul_shift_add(a: int, b: int) -> int:
    """A shift-add multiplier, the structure an array multiplier implements."""
    result = 0
    i = 0
    rest = b
    while rest:
        if rest & 1:
            result += a << i
        rest >>= 1
        i += 1
    return result
