"""Lab 00: bits and gates, in Python.

Everything is built from one primitive, `nand`, the way a standard-cell library
is built from a handful of characterized cells. Each layer is defined only in
terms of the layer below it, so the tests can pin one to the next.
"""

from __future__ import annotations


def nand(a: bool, b: bool) -> bool:
    """The one primitive: NAND is 0 only when both inputs are 1."""
    return not (a and b)


def NOT(a: bool) -> bool:  # noqa: N802 (gate names read better upper case)
    return nand(a, a)


def AND(a: bool, b: bool) -> bool:  # noqa: N802
    return NOT(nand(a, b))


def OR(a: bool, b: bool) -> bool:  # noqa: N802
    return nand(NOT(a), NOT(b))


def XOR(a: bool, b: bool) -> bool:  # noqa: N802
    """XOR, built from four NANDs the standard way."""
    return nand(nand(a, nand(a, b)), nand(b, nand(a, b)))


def mux(sel: bool, a: bool, b: bool) -> bool:
    """A 2:1 multiplexer: passes `a` when `sel` is false, `b` when true."""
    return OR(AND(NOT(sel), a), AND(sel, b))


def full_adder(a: bool, b: bool, cin: bool) -> tuple[bool, bool]:
    """A full adder: returns (sum, carry_out)."""
    return XOR(XOR(a, b), cin), OR(AND(a, b), OR(AND(b, cin), AND(a, cin)))


def ripple_add(a: list[bool], b: list[bool]) -> tuple[list[bool], bool]:
    """Ripple-carry add of two equal-width vectors, least significant bit first."""
    if len(a) != len(b):
        raise ValueError("operands must be the same width")
    carry = False
    out: list[bool] = []
    for i in range(len(a)):
        s, carry = full_adder(a[i], b[i], carry)
        out.append(s)
    return out, carry


def to_bits(value: int, width: int) -> list[bool]:
    """An unsigned value as a fixed-width bit vector, least significant bit first."""
    return [bool((value >> i) & 1) for i in range(width)]


def from_bits(bits: list[bool]) -> int:
    """A bit vector, least significant bit first, as an unsigned value."""
    return sum((1 << i) for i, bit in enumerate(bits) if bit)


class DFlipFlop:
    """Samples `d` on an edge and holds it."""

    def __init__(self) -> None:
        self._q = False

    def tick(self, d: bool) -> bool:
        self._q = bool(d)
        return self._q

    @property
    def q(self) -> bool:
        return self._q


class Register8:
    """Eight D flip-flops sharing a clock: a byte register."""

    def __init__(self) -> None:
        self._flops = [DFlipFlop() for _ in range(8)]

    def tick(self, value: int) -> int:
        for i, flop in enumerate(self._flops):
            flop.tick(bool((value >> i) & 1))
        return self.value()

    def value(self) -> int:
        return from_bits([flop.q for flop in self._flops])


class Machine:
    """A minimal accumulator machine: one register, a program counter, a halt flag."""

    def __init__(self) -> None:
        self.acc = 0
        self.halted = False

    def run(self, program: list[tuple[str, int] | tuple[str]]) -> None:
        for insn in program:
            if self.halted:
                break
            op, *args = insn
            self.step(op, args[0] if args else 0)

    def step(self, op: str, arg: int = 0) -> None:
        if op == "load":
            self.acc = arg & 0xFF
        elif op == "add":
            self.acc = (self.acc + arg) & 0xFF
        elif op == "sub":
            self.acc = (self.acc - arg) & 0xFF
        elif op == "xor":
            self.acc ^= arg & 0xFF
        elif op == "halt":
            self.halted = True
        else:
            raise ValueError(f"unknown opcode: {op}")
