# Lab 35: testing and correctness

The companion code for module 41. A small expression parser is checked three
ways: examples, a property, and a fuzzer.

The grammar:

```
expr   := term (('+' | '-') term)*
term   := factor ('*' factor)*
factor := INT | '(' expr ')'
```

## The three checks

- **Example test.** For a known input, expect a known output. This is how a bug
  gets pinned.
- **Property test.** For many randomly generated trees, printing the tree and
  parsing it again gives back the same tree. The generator explores inputs a
  person would not think to write.
- **Fuzzer.** For many random and malformed strings, the parser either returns a
  tree or raises `ParseError`, never any other exception, and the error position
  is inside the input. This checks that the parser fails cleanly on input it
  never expected.

## Run it

Rust:

```bash
cd rust
cargo test
```

Python:

```bash
cd python
python demo.py
python -m pytest -q   # if pytest is installed
```

## What the tests pin

- Known expressions parse and print as expected.
- Bad input raises `ParseError`, not a crash.
- The round-trip property holds over hundreds of generated trees.
- Thousands of fuzzed strings produce no exception other than `ParseError`.
