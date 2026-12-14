"""A tiny compiler for a calculator with a print statement.

Guide: /build/tiny-compiler

The guide's snippets are in Rust. There is no Rust toolchain here, so this
starter is the same pipeline in Python with the standard library only. The
structure (Token, Expr, Op, lex, parse, compile, run) is the same.

Grammar (Step 1):
    program    -> statement* EOF
    statement  -> "print" expression ";"
    expression -> term (("+" | "-") term)*
    term       -> factor (("*" | "/") factor)*
    factor     -> "-" factor | primary
    primary    -> NUMBER | "(" expression ")"

Done here: Step 2 (lexer) and Step 3 (parser). A well-formed program lexes and
parses into a tree, which is what the tests check.

Still to build:
    Step 4: the bytecode, a small instruction set for a stack machine.
    Step 5: compile the tree to bytecode with a post-order walk.
    Step 6: run the bytecode on a value stack.
    Step 7: carry a position through lex and parse so every error names the
            token it choked on.
    Step 8: variables, comparisons, then if and while.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

# Step 2: token kinds. Punctuation tokens carry their own text as the kind.
NUMBER = "number"
PRINT = "print"
EOF = "eof"
PUNCTUATION = set("+-*/();")


@dataclass
class Token:
    kind: str
    value: Optional[int] = None


# Step 2: the lexer reads characters and emits tokens.
def lex(src: str) -> list[Token]:
    tokens: list[Token] = []
    i = 0
    n = len(src)
    while i < n:
        c = src[i]
        if c.isspace():
            i += 1
        elif c in PUNCTUATION:
            tokens.append(Token(c))
            i += 1
        elif c.isdigit():
            j = i
            while j < n and src[j].isdigit():
                j += 1
            tokens.append(Token(NUMBER, int(src[i:j])))
            i = j
        elif c.isalpha():
            j = i
            while j < n and src[j].isalpha():
                j += 1
            word = src[i:j]
            # Scan the whole word, then compare, so `printer` is a clear error
            # rather than `print` followed by garbage (Step 2).
            if word != "print":
                raise SyntaxError(f"unknown word {word!r} at {i}")
            tokens.append(Token(PRINT))
            i = j
        else:
            raise SyntaxError(f"unexpected character {c!r} at {i}")
    tokens.append(Token(EOF))
    return tokens


# Step 3: the syntax tree. Each parser rule returns one of these.
@dataclass
class Number:
    value: int


@dataclass
class Unary:
    inner: "Expr"


@dataclass
class Binary:
    op: str
    left: "Expr"
    right: "Expr"


Expr = (Number | Unary | Binary)

# A statement is a kind and an expression, for now always ("print", expr).
Statement = tuple[str, Expr]


# Step 3: the parser is a direct translation of the grammar. Each rule is a
# function that consumes tokens and returns a tree node.
class Parser:
    def __init__(self, tokens: list[Token]):
        self.tokens = tokens
        self.pos = 0

    def peek(self) -> Token:
        return self.tokens[self.pos]

    def advance(self) -> Token:
        token = self.tokens[self.pos]
        self.pos += 1
        return token

    def expect(self, kind: str) -> Token:
        token = self.peek()
        if token.kind != kind:
            raise SyntaxError(f"expected {kind!r}, got {token.kind!r}")
        return self.advance()

    def parse_program(self) -> list[Statement]:
        statements: list[Statement] = []
        while self.peek().kind != EOF:
            statements.append(self.statement())
        return statements

    def statement(self) -> Statement:
        self.expect(PRINT)
        expr = self.expression()
        self.expect(";")
        return ("print", expr)

    def expression(self) -> Expr:
        # A loop over the same operator level makes 10 - 3 - 2 left associative.
        left = self.term()
        while self.peek().kind in ("+", "-"):
            op = self.advance().kind
            left = Binary(op, left, self.term())
        return left

    def term(self) -> Expr:
        left = self.factor()
        while self.peek().kind in ("*", "/"):
            op = self.advance().kind
            left = Binary(op, left, self.factor())
        return left

    def factor(self) -> Expr:
        if self.peek().kind == "-":
            self.advance()
            return Unary(self.factor())
        return self.primary()

    def primary(self) -> Expr:
        token = self.peek()
        if token.kind == NUMBER:
            self.advance()
            return Number(token.value)
        if token.kind == "(":
            self.advance()
            expr = self.expression()
            self.expect(")")
            return expr
        raise SyntaxError(f"expected a number or '(', got {token.kind!r}")


# Step 4: a tiny instruction set for a stack machine.
#   Constant(n) pushes n, Add pops two and pushes one, Print pops one.
# TODO: define Op (Constant, Add, Sub, Mul, Div, Negate, Print).

# Step 5: compile a tree to bytecode with a post-order walk.
# TODO: def compile_program(statements) -> list[Op]: ...

# Step 6: run the bytecode on a value stack.
# TODO: def run(program) -> list[int]: ...


def main(argv: list[str]) -> None:
    src = argv[1] if len(argv) > 1 else "print 1 + 2 * 3;"
    statements = Parser(lex(src)).parse_program()
    print(f"source: {src}")
    for kind, expr in statements:
        print(f"parsed {kind}: {expr}")
    # Steps 4 to 6 go here once you implement them: compile the tree, then run.
    print("(compiling to bytecode and running the VM is the part left to build)")


if __name__ == "__main__":
    import sys

    main(sys.argv)
