"""Lab 14: a tiny compiler pipeline from source to bytecode, in Python.

The whole pipeline is here, small enough to hold in your head: a lexer, a parser that
builds a syntax tree with the usual precedence, a constant folder over the tree, a
compiler to a stack machine's bytecode, and a virtual machine that runs it. The
constant folder and the bytecode compiler are the two passes the module calls out,
written out at the size a garden fits in.
"""

from __future__ import annotations

# Tokens: ('num', value) or (op, None) where op is one of + - * / ( ).
Token = tuple[str, int | None]

# Trees: ('num', value) or (op, left, right).
Expr = tuple


def lex(src: str) -> list[Token]:
    """Turn source text into tokens."""
    out: list[Token] = []
    i = 0
    while i < len(src):
        c = src[i]
        if c in ' \t\n\r':
            i += 1
        elif c in '+-*/()':
            out.append((c, None))
            i += 1
        elif c.isdigit():
            j = i
            while j < len(src) and src[j].isdigit():
                j += 1
            out.append(('num', int(src[i:j])))
            i = j
        else:
            raise SyntaxError(f'unexpected character {c!r}')
    return out


class _Parser:
    """Recursive descent with the usual precedence: + - below * /, parentheses on top."""

    def __init__(self, tokens: list[Token]) -> None:
        self.tokens = tokens
        self.pos = 0

    def peek(self) -> Token | None:
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def bump(self) -> Token | None:
        t = self.peek()
        if t is not None:
            self.pos += 1
        return t

    def expr(self) -> Expr:
        left = self.term()
        while self.peek() is not None and self.peek()[0] in '+-':
            op = self.bump()[0]
            left = (op, left, self.term())
        return left

    def term(self) -> Expr:
        left = self.factor()
        while self.peek() is not None and self.peek()[0] in '*/':
            op = self.bump()[0]
            left = (op, left, self.factor())
        return left

    def factor(self) -> Expr:
        tok = self.bump()
        if tok is None:
            raise SyntaxError('unexpected end of input')
        kind, value = tok
        if kind == 'num':
            return ('num', value)
        if kind == '(':
            e = self.expr()
            closing = self.bump()
            if closing is None or closing[0] != ')':
                raise SyntaxError("expected ')'")
            return e
        raise SyntaxError(f'unexpected token {tok!r}')


def parse(tokens: list[Token]) -> Expr:
    p = _Parser(tokens)
    e = p.expr()
    if p.pos != len(tokens):
        raise SyntaxError('trailing tokens')
    return e


def fold(e: Expr) -> Expr:
    """Fold subexpressions whose operands are all constants."""
    if e[0] == 'num':
        return e
    op = e[0]
    left = fold(e[1])
    right = fold(e[2])
    if left[0] == 'num' and right[0] == 'num':
        x, y = left[1], right[1]
        if op == '+':
            return ('num', x + y)
        if op == '-':
            return ('num', x - y)
        if op == '*':
            return ('num', x * y)
        if op == '/' and y != 0:
            return ('num', x // y)
    return (op, left, right)


def compile(e: Expr) -> list[tuple]:
    """Compile a tree to stack-machine bytecode by a post-order walk."""
    out: list[tuple] = []
    _emit(e, out)
    return out


def _emit(e: Expr, out: list[tuple]) -> None:
    if e[0] == 'num':
        out.append(('push', e[1]))
        return
    _emit(e[1], out)
    _emit(e[2], out)
    out.append({'+': ('add',), '-': ('sub',), '*': ('mul',), '/': ('div',)}[e[0]])


def run(code: list[tuple]) -> int:
    """Run bytecode on a value stack."""
    stack: list[int] = []
    for op in code:
        if op[0] == 'push':
            stack.append(op[1])
            continue
        if len(stack) < 2:
            raise ValueError('stack underflow')
        b = stack.pop()
        a = stack.pop()
        if op[0] == 'add':
            stack.append(a + b)
        elif op[0] == 'sub':
            stack.append(a - b)
        elif op[0] == 'mul':
            stack.append(a * b)
        elif op[0] == 'div':
            if b == 0:
                raise ValueError('division by zero')
            stack.append(a // b)
    if len(stack) != 1:
        raise ValueError(f'stack ended with {len(stack)} values')
    return stack[0]


def eval_source(src: str) -> int:
    """The whole pipeline, without the folding pass."""
    return run(compile(parse(lex(src))))


def eval_folded(src: str) -> int:
    """The whole pipeline with the folding pass, so the bytecode is shorter."""
    return run(compile(fold(parse(lex(src)))))
