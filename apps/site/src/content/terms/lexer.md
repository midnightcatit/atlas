---
tier: working
domain: compilers and runtimes
kind: mechanism
related: [token, intermediate representation, compiler, runtime]
last_reviewed: 2026-12-18
---

The compiler pass that turns raw source text into a stream of tokens, such as numbers, names, and operators.

## In plain terms

:::plain[In plain terms]
The first pass of a compiler turns raw source text into a stream of tokens: numbers, names, operators, and punctuation. It reads the characters and groups them into meaningful pieces, so everything downstream works on tokens rather than individual letters. A name like `total` becomes one token, not five characters, and whitespace disappears.
:::

## A concrete example

Given `total = price * 1.08`, the [[lexer]] emits a name token for `total`, an equals token, a name for `price`, a star, the number `1.08`, and the end of input. The parser then works on those tokens to build the expression tree, and never has to look at a single character. The same pass is what a syntax highlighter runs to colour your code, though it throws the result away once the colours are drawn.

## Where you meet it

You meet the lexer at the front of every compiler and interpreter, and in JSON, CSV and configuration parsers that must turn text into structure. Tools like `lex` and `flex` exist just to generate one from a set of rules. In a small language it is a few dozen lines; in a large one it handles keywords, comments and string escapes, and passes a clean token stream to the parser that follows.

## Related terms

- [[token]]
- [[intermediate representation]]
- [[compiler]]
- [[runtime]]

## Used in

- [20 Compilers, linkers, and runtimes](/systems/compilers-and-runtimes)
- [Build a tiny compiler](/build/tiny-compiler)
