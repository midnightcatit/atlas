# tiny-compiler starter

A runnable skeleton for the tiny compiler guide. The language is a calculator
with a `print` statement: source text becomes tokens, tokens become a tree,
and the tree is meant to become bytecode for a small stack machine.

Guide: /build/tiny-compiler

## What is here

- `compiler.py`: the lexer (Step 2) and the parser (Step 3), plus the `Token`,
  `Expr`, and `Statement` types. The bytecode, the compiler, and the VM are
  left as clear TODOs.
- `test_compiler.py`: tests for the parts the skeleton already does.

The guide's snippets are in Rust. There is no Rust toolchain on this machine,
and installing one is out of scope, so this starter is the Python standard
library version of the same pipeline. The grammar, the token set, the tree
shapes, and the op set are the same as the guide.

## Run it

Needs Python 3.10 or newer. No packages, no install step.

Lex and parse a program and print the tree:

    python3 compiler.py "print 1 + 2 * 3;"

Run the tests:

    python3 -m unittest -v

or, the same tests without the discovery step:

    python3 test_compiler.py

## What to build first

The lexer and the parser are done. The interesting half is left for you. Work
in this order:

1. Step 4: define the instruction set, `Op`, with `Constant`, `Add`, `Sub`,
   `Mul`, `Div`, `Negate`, and `Print`, each with a fixed stack effect.
2. Step 5: `compile_program`, a post-order walk of the tree into bytecode.
3. Step 6: `run`, the virtual machine: a value stack and a loop over the
   instructions, with a stack-underflow and a division-by-zero check.
4. Step 7: carry a position through the lexer and parser so an error names the
   token it choked on.
5. Step 8: variables with a slot table and `Load` and `Store`, then
   comparisons, then `if` and `while` with jumps.

The guide's "What to check" list is the test plan to grow into, including the
precedence, associativity, and error cases.
