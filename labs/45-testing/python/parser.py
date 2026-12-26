"""Lab 35: a small expression parser, a printer, and the generators a property
test and a fuzzer need.

The grammar:
    expr   := term (('+' | '-') term)*
    term   := factor ('*' factor)*
    factor := INT | '(' expr ')'

The parser raises ParseError with a position on anything it cannot read, which is
what lets the fuzzer check that it fails cleanly on input it never expected.
"""

from __future__ import annotations

import random


class ParseError(Exception):
    def __init__(self, message: str, position: int) -> None:
        super().__init__(f'{message} at {position}')
        self.position = position


def tokenize(s: str) -> list[tuple]:
    tokens: list[tuple] = []
    i = 0
    while i < len(s):
        c = s[i]
        if c.isspace():
            i += 1
        elif c.isdigit():
            j = i
            while j < len(s) and s[j].isdigit():
                j += 1
            tokens.append(('int', int(s[i:j]), i))
            i = j
        elif c in '+-*()':
            tokens.append((c, i))
            i += 1
        else:
            raise ParseError(f'unexpected character {c!r}', i)
    tokens.append(('eof', len(s)))
    return tokens


class Parser:
    def __init__(self, tokens: list[tuple]) -> None:
        self.tokens = tokens
        self.i = 0

    def peek(self) -> tuple:
        return self.tokens[self.i]

    def advance(self) -> tuple:
        token = self.tokens[self.i]
        self.i += 1
        return token

    def expr(self) -> tuple:
        node = self.term()
        while self.peek()[0] in ('+', '-'):
            op = self.advance()[0]
            rhs = self.term()
            node = (('add' if op == '+' else 'sub'), node, rhs)
        return node

    def term(self) -> tuple:
        node = self.factor()
        while self.peek()[0] == '*':
            self.advance()
            rhs = self.factor()
            node = ('mul', node, rhs)
        return node

    def factor(self) -> tuple:
        token = self.peek()
        if token[0] == 'int':
            self.advance()
            return ('num', token[1])
        if token[0] == '(':
            self.advance()
            node = self.expr()
            if self.peek()[0] != ')':
                raise ParseError('expected )', self.peek()[-1])
            self.advance()
            return node
        raise ParseError('expected a number or (', token[-1])


def parse(s: str) -> tuple:
    parser = Parser(tokenize(s))
    node = parser.expr()
    token = parser.peek()
    if token[0] != 'eof':
        raise ParseError(f'unexpected {token[0]!r}', token[-1])
    return node


def to_string(ast: tuple) -> str:
    kind = ast[0]
    if kind == 'num':
        return str(ast[1])
    if kind == 'add':
        return f'({to_string(ast[1])} + {to_string(ast[2])})'
    if kind == 'sub':
        return f'({to_string(ast[1])} - {to_string(ast[2])})'
    return f'({to_string(ast[1])} * {to_string(ast[2])})'


def random_ast(rng: random.Random, depth: int = 0) -> tuple:
    """A random tree, used to feed the round-trip property."""
    if depth >= 3 or rng.random() < 0.35:
        return ('num', rng.randint(0, 99))
    op = rng.choice(['add', 'sub', 'mul'])
    return (op, random_ast(rng, depth + 1), random_ast(rng, depth + 1))
