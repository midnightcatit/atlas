"""Lab 04: a small instruction set, encoded and executed, in Python.

An instruction is a 32-bit word: opcode (6) | rd (4) | rs (4) | rt (4) | imm (14).
The opcode says how to read the rest, which is the whole idea of an instruction
format. Encode, decode, then run the machine and check the result.
"""

from __future__ import annotations

OPS = {
    'loadimm': 0,
    'add': 1,
    'sub': 2,
    'and': 3,
    'or': 4,
    'xor': 5,
    'load': 6,
    'store': 7,
    'beq': 8,
    'bne': 9,
    'jmp': 10,
    'halt': 11,
}
OPS_INV = {v: k for k, v in OPS.items()}

REGS = 8
MEM = 256


def encode(insn: tuple) -> int:
    """Encode an instruction tuple into its 32-bit word."""
    name = insn[0]
    rd = rs = rt = imm = 0
    if name == 'loadimm':
        rd, imm = insn[1], insn[2]
    elif name in ('add', 'sub', 'and', 'or', 'xor'):
        rd, rs, rt = insn[1], insn[2], insn[3]
    elif name == 'load':
        rd, rs, imm = insn[1], insn[2], insn[3]
    elif name == 'store':
        rt, rs, imm = insn[1], insn[2], insn[3]
    elif name in ('beq', 'bne'):
        rs, rt, imm = insn[1], insn[2], insn[3]
    elif name == 'jmp':
        imm = insn[1]
    return (
        (OPS[name] << 26)
        | ((rd & 0xF) << 22)
        | ((rs & 0xF) << 18)
        | ((rt & 0xF) << 14)
        | (imm & 0x3FFF)
    )


def _sign14(value: int) -> int:
    value &= 0x3FFF
    return value - 0x4000 if value & 0x2000 else value


def decode(word: int) -> tuple:
    """Decode a 32-bit word back into an instruction tuple."""
    op = (word >> 26) & 0x3F
    rd = (word >> 22) & 0xF
    rs = (word >> 18) & 0xF
    rt = (word >> 14) & 0xF
    imm = _sign14(word)
    name = OPS_INV.get(op, 'halt')
    if name == 'loadimm':
        return ('loadimm', rd, imm)
    if name in ('add', 'sub', 'and', 'or', 'xor'):
        return (name, rd, rs, rt)
    if name == 'load':
        return ('load', rd, rs, imm)
    if name == 'store':
        return ('store', rt, rs, imm)
    if name in ('beq', 'bne'):
        return (name, rs, rt, imm)
    if name == 'jmp':
        return ('jmp', imm)
    return ('halt',)


class Machine:
    """Registers, a program counter, memory, and a halt flag."""

    def __init__(self) -> None:
        self.regs = [0] * REGS
        self.pc = 0
        self.mem = [0] * MEM
        self.halted = False

    def reg(self, i: int) -> int:
        return self.regs[i]

    def run(self, program: list[int]) -> None:
        while not self.halted and self.pc < len(program):
            self.step(decode(program[self.pc]))

    def step(self, insn: tuple) -> None:
        here = self.pc
        self.pc += 1
        name = insn[0]
        if name == 'loadimm':
            self.regs[insn[1]] = insn[2]
        elif name == 'add':
            self.regs[insn[1]] = self.regs[insn[2]] + self.regs[insn[3]]
        elif name == 'sub':
            self.regs[insn[1]] = self.regs[insn[2]] - self.regs[insn[3]]
        elif name == 'and':
            self.regs[insn[1]] = self.regs[insn[2]] & self.regs[insn[3]]
        elif name == 'or':
            self.regs[insn[1]] = self.regs[insn[2]] | self.regs[insn[3]]
        elif name == 'xor':
            self.regs[insn[1]] = self.regs[insn[2]] ^ self.regs[insn[3]]
        elif name == 'load':
            self.regs[insn[1]] = self.mem[self.regs[insn[2]] + insn[3]]
        elif name == 'store':
            self.mem[self.regs[insn[2]] + insn[3]] = self.regs[insn[1]]
        elif name == 'beq':
            if self.regs[insn[1]] == self.regs[insn[2]]:
                self.pc = here + insn[3]
        elif name == 'bne':
            if self.regs[insn[1]] != self.regs[insn[2]]:
                self.pc = here + insn[3]
        elif name == 'jmp':
            self.pc = here + insn[1]
        elif name == 'halt':
            self.halted = True
        else:
            raise ValueError(f'unknown instruction: {name}')
