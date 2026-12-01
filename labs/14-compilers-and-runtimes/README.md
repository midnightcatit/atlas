# Lab 14: compilers, linkers, and runtimes

The companion code for module 14. A tiny compiler pipeline from source to bytecode:
lex, parse, fold constants, compile to a stack machine, and run it. The constant
folder is the "as-if rule" pass you wrote yourself, and the bytecode is what the
optimizer's work turns into.

The layering, bottom to top:

1. **Lexer.** Source text to tokens.
2. **Parser.** Tokens to a syntax tree, with the usual precedence and parentheses.
3. **Constant folder.** A tree pass that collapses any subtree whose operands are all
   numbers, so `2 * 3 + 1` becomes `7` before code is emitted.
4. **Bytecode compiler.** A post-order walk of the tree into stack machine
   instructions: push, add, subtract, multiply, divide.
5. **Virtual machine.** A value stack that runs the bytecode.
6. Tests that pin a known source to a known token stream, a known tree to a known
   bytecode, and a known program to a known result, with and without folding.

The point of compiling the same tree twice, once folded and once not, is that the
result is identical and the instruction stream is not. That is the as-if rule in one
line: the optimizer changes the cost, and only the cost.

## Run it

Rust:

```bash
cd rust
cargo test
```

C++:

```bash
cmake -S cpp -B cpp/build && cmake --build cpp/build && ./cpp/build/minicomp
```

Python:

```bash
cd python
python demo.py
python -m pytest -q          # if pytest is installed
python -c "import test_minicomp as t; [getattr(t, n)() for n in dir(t) if n.startswith('test_')]"
```

The last line runs the tests with nothing but the standard library.
