"""Assemble a program by hand, disassemble it back, and run it, so the encoding
does something you can watch."""

from isa import Machine, decode, encode, _sign14  # noqa: F401


def disasm(insn: tuple) -> str:
    name = insn[0]
    if name == 'loadimm':
        return f'loadimm r{insn[1]}, {insn[2]}'
    if name in ('add', 'sub', 'and', 'or', 'xor'):
        return f'{name} r{insn[1]}, r{insn[2]}, r{insn[3]}'
    if name == 'load':
        return f'load r{insn[1]}, {insn[3]}(r{insn[2]})'
    if name == 'store':
        return f'store r{insn[1]}, {insn[3]}(r{insn[2]})'
    if name in ('beq', 'bne'):
        return f'{name} r{insn[1]}, r{insn[2]}, {insn[3]}'
    if name == 'jmp':
        return f'jmp {insn[1]}'
    return name


def main() -> None:
    program = [
        ('loadimm', 0, 0),
        ('loadimm', 1, 10),
        ('add', 0, 0, 1),
        ('loadimm', 2, 1),
        ('sub', 1, 1, 2),
        ('loadimm', 3, 0),
        ('bne', 1, 3, -4),
        ('halt',),
    ]
    print('assembled program, with the 32-bit word and the decoded form:')
    for i, insn in enumerate(program):
        word = encode(insn)
        print(f'  {i}: {word:08x}  {disasm(decode(word))}')

    m = Machine()
    m.run([encode(i) for i in program])
    print(f'\nran the loop: r0 = {m.reg(0)} (the sum 1 + 2 + ... + 10)')


if __name__ == '__main__':
    main()
