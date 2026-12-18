---
tier: working
domain: compilers and runtimes
kind: concept
related: [jit, compiler, runtime, executable]
last_reviewed: 2026-12-18
---

Compiling the whole program before it runs, so the runtime is left with little more than a launcher.

## In plain terms

:::plain[In plain terms]
[[Ahead-of-time]] compilation translates a program all the way to machine code before anyone runs it, so the shipped file is already executable and the user just launches it. The opposite is compiling while the program runs, on the fly. The choice trades startup speed and predictability against the freedom to optimize for the exact machine and inputs seen at run time.
:::

## A concrete example

`gcc -O2 hello.c -o hello` reads the source and writes a binary that starts in under a millisecond, because there is nothing left to compile. A Java program instead starts the JVM, which interprets at first and then compiles the hot methods as it runs, so the first few thousand calls are slow and later ones are fast. For a short command-line tool that is a bad trade; for a server that runs for hours, the warm-up is worth it.

## Where you meet it

You meet ahead-of-time builds in gcc and clang for C and C++, the Go toolchain, and Rust's release builds. Android compiles apps ahead of time when they are installed, and a TensorFlow model can be compiled ahead of time so the runtime is little more than a launcher. The [[jit]] path is the other side of the same coin, and most [[runtime|runtimes]] pick one, or run a mix of both.

## Related terms

- [[jit]]
- [[compiler]]
- [[runtime]]
- [[executable]]

## Used in

- [64 The compiler and the runtime](/runtime/compiler-and-runtime)
- [68 Execution and shapes](/runtime/execution-and-shapes)
