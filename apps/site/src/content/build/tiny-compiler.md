---
title: Build a tiny compiler
last_reviewed: 2026-12-01
references:
  - Nystrom, Crafting Interpreters, Genever Benning, 2021
  - Pratt, "Top Down Operator Precedence", POPL, 1973
  - Aho, Lam, Sethi and Ullman, Compilers: Principles, Techniques, and Tools, 2nd ed., 2006
  - Intel, Intel 64 and IA-32 Architectures Software Developer's Manual, for the stack machine model
---

You will build the whole compiler pipeline in one sitting: source text becomes tokens, tokens become a tree, the tree becomes a flat list of instructions, and a small loop runs those instructions on a stack. The language is a calculator with a `print` statement, small enough that every line is yours and nothing is hidden.

It is worth building because a compiler is the clearest example of a pipeline of translations, where each stage only has to understand the stage before it. Once you have written one, a regex engine, a query planner, and a config parser all look like the same shape.

:::plain[In plain terms]
A compiler turns text into a program in steps. First it chops the text into words. Then it groups the words into a tree that shows what belongs to what. Then it walks the tree and emits small instructions. Then a loop runs those instructions one at a time, using a stack to hold the numbers it is working on. Each step is a function, and each one is testable on its own.
:::

## Step 1: Write the grammar down

Fix the language before you write any code. A grammar is the spec.

```text
program    -> statement* EOF ;
statement  -> "print" expression ";" ;
expression -> term ( ("+" | "-") term )* ;
term       -> factor ( ("*" | "/") factor )* ;
factor     -> "-" factor | primary ;
primary    -> NUMBER | "(" expression ")" ;
```

The ladder of rules encodes precedence: `expression` calls `term`, which calls `factor`, which reaches `primary`. Multiplication binds tighter than addition because `term` sits below `expression` in the call chain. Writing the binary rules as `a (op a)*` instead of `a op a` avoids left recursion, which would make a recursive descent parser call itself forever.

:::figure[compiler-pipeline]

## Step 2: Lexer, text to tokens

The [[lexer]] reads characters and emits tokens. Numbers become `Number`, punctuation becomes its own token, and the `print` keyword becomes `Print`. Whitespace is skipped.

```rust
#[derive(Debug, Clone, PartialEq)]
enum Token {
    Number(i64), Plus, Minus, Star, Slash, LParen, RParen, Semi, Print, Eof,
}

fn lex(src: &str) -> Result<Vec<Token>, String> {
    let cs: Vec<char> = src.chars().collect();
    let mut i = 0;
    let mut out = Vec::new();
    while i < cs.len() {
        let c = cs[i];
        let punct = match c {
            '+' => Some(Token::Plus), '-' => Some(Token::Minus),
            '*' => Some(Token::Star), '/' => Some(Token::Slash),
            '(' => Some(Token::LParen), ')' => Some(Token::RParen),
            ';' => Some(Token::Semi), _ => None,
        };
        if c.is_whitespace() { i += 1; }
        else if let Some(t) = punct { out.push(t); i += 1; }
        else if c.is_ascii_digit() {
            let start = i;
            while i < cs.len() && cs[i].is_ascii_digit() { i += 1; }
            let text: String = cs[start..i].iter().collect();
            let n: i64 = text.parse().map_err(|_| format!("bad number {text}"))?;
            out.push(Token::Number(n));
        } else if c.is_alphabetic() {
            let start = i;
            while i < cs.len() && cs[i].is_alphabetic() { i += 1; }
            let word: String = cs[start..i].iter().collect();
            match word.as_str() {
                "print" => out.push(Token::Print),
                other => return Err(format!("unknown word {other}")),
            }
        } else {
            return Err(format!("unexpected character {c}"));
        }
    }
    out.push(Token::Eof);
    Ok(out)
}
```

The `print` keyword is matched by scanning the whole word and then comparing, so `printer` is a clear error rather than a `print` followed by garbage.

## Step 3: Parser, tokens to a tree

The parser is a direct translation of the grammar. Each rule becomes a function that consumes tokens and returns a tree node.

```rust
#[derive(Debug)]
enum Expr { Number(i64), Unary(Box<Expr>), Binary(char, Box<Expr>, Box<Expr>) }

struct Parser { tokens: Vec<Token>, pos: usize }

impl Parser {
    fn peek(&self) -> &Token { &self.tokens[self.pos] }
    fn advance(&mut self) -> Token {
        let t = self.tokens[self.pos].clone(); self.pos += 1; t
    }
    fn expression(&mut self) -> Result<Expr, String> {
        let mut left = self.term()?;
        loop {
            match self.peek() {
                Token::Plus | Token::Minus => {
                    let op = if self.advance() == Token::Plus { '+' } else { '-' };
                    let right = self.term()?;
                    left = Expr::Binary(op, Box::new(left), Box::new(right));
                }
                _ => return Ok(left),
            }
        }
    }
}
```

The loop over the same operator level is what makes `10 - 3 - 2` parse as `(10 - 3) - 2`, the left [[associativity]] you want. The `term` and `factor` functions follow the same shape with `*`, `/` and the unary minus. This is recursive descent: the call chain is the grammar.

## Step 4: The bytecode

Define a tiny [[instruction set]] for a stack machine. Each instruction has a fixed effect on the stack, and the whole program is a `Vec` of them.

```rust
enum Op {
    Constant(i64),   // push
    Add, Sub, Mul, Div,
    Negate,          // replace the top with its negation
    Print,           // pop and print
}
```

:::figure[pass-effects]

The stack effects are the contract: `Constant` pushes one, `Add` pops two and pushes one, `Print` pops one. A stack machine is the shape of the bytecode inside the JVM and the Python interpreter, and it is the same model as the accumulator machine in module 10, with the operand stack made explicit.

## Step 5: Compile the tree to bytecode

Compiling is a post-order walk: compile the operands, then the operator.

```rust
fn compile(expr: &Expr, out: &mut Vec<Op>) {
    match expr {
        Expr::Number(n) => out.push(Op::Constant(*n)),
        Expr::Unary(inner) => { compile(inner, out); out.push(Op::Negate); }
        Expr::Binary(op, l, r) => {
            compile(l, out);
            compile(r, out);
            out.push(match op {
                '+' => Op::Add, '-' => Op::Sub, '*' => Op::Mul, '/' => Op::Div,
                _ => unreachable!(),
            });
        }
    }
}
```

A `print` statement compiles to `compile(expr)` then `Print`, and the program is the concatenation of its statements. After a `Print`, the stack is back where it started, so statements cannot leak values into each other.

## Step 6: Run the bytecode

The [[virtual machine]] is a stack, a program counter, and a loop.

```rust
fn run(program: &[Op]) -> Result<(), String> {
    let mut stack: Vec<i64> = Vec::new();
    for op in program {
        match op {
            Op::Constant(n) => stack.push(*n),
            Op::Negate => {
                let v = stack.pop().ok_or("stack underflow")?;
                stack.push(-v);
            }
            Op::Add | Op::Sub | Op::Mul | Op::Div => {
                let b = stack.pop().ok_or("stack underflow")?;
                let a = stack.pop().ok_or("stack underflow")?;
                let v = match op {
                    Op::Add => a + b, Op::Sub => a - b, Op::Mul => a * b,
                    Op::Div => if b == 0 { return Err("division by zero".into()) } else { a / b },
                    _ => unreachable!(),
                };
                stack.push(v);
            }
            Op::Print => println!("{}", stack.pop().ok_or("stack underflow")?),
        }
    }
    Ok(())
}
```

The error checks are not decoration. A stack underflow means the compiler and the machine disagree about a stack effect, which is the one bug this design can have, so the machine should say so rather than panic.

## Step 7: Wire it together and report errors

Read the tokens, loop while the next token is not `Eof`, parse a `print` statement, compile it, and run the whole program. Carry the position through the lexer and parser so every error can name the token it choked on. Good errors are most of the difference between a toy and a tool.

## Step 8: Extend it

Once the base works, add one thing at a time: variables with a slot table and a `Load` and `Store` op, then comparisons, then `if` and `while` with jumps and a small patch-up for forward targets. Each addition is one grammar rule, one parser function, and a few opcodes.

## What to check

- Lexer: multi-digit numbers, leading whitespace, a trailing newline, and an unknown character that should error.
- Precedence: `1 + 2 * 3` prints `7`, not `9`.
- Associativity: `10 - 3 - 2` prints `5`.
- Unary minus: `-3 * 4` prints `-12`, and `-(1 + 2)` prints `-3`.
- Parentheses: `(1 + 2) * 3` prints `9`.
- Errors: `print 1 +;` reports a position, and `print 1 / 0;` reports division by zero.
- Stack balance: after every program the stack is empty.

The failure modes worth trying on purpose:

- A parser that loops forever on an unexpected token instead of returning an error.
- A stack effect mistake, where `Negate` leaves the operand instead of replacing it.
- Integer overflow on a large multiply. Rust panics in debug and wraps in release, and that difference is worth seeing.
- A precedence bug that only shows with three operators.

## Where to go next

Read module 20 for the full pipeline, optimization passes, linking, and what the compiler is allowed to assume; and module 38 for the data structures, the tree and the stack, that every stage is built from.
