---
tier: working
domain: compilers and runtimes
kind: mechanism
related: [ahead-of-time, compiler, runtime, warm start]
last_reviewed: 2026-12-18
---

Just-in-time compilation: compiling while the program is running, so the compiler sits inside the runtime instead of finishing at build time.

## In plain terms

:::plain[In plain terms]
Just-in-time compilation means compiling while the program runs, so the compiler lives inside the runtime rather than finishing at build time. The program starts quickly, interpreted or lightly compiled, and as it runs the runtime watches which parts are hot and compiles those to machine code. The work is paid during execution, and the reward is code tuned to what the program is actually doing.
:::

## A concrete example

A Java program starts by interpreting bytecode, then after a method has run a few thousand times the runtime compiles it, and if it runs a lot more it may recompile it with heavier optimization. The first calls are slow and later ones fast, a warm-up that a short command-line run never escapes. A browser's JavaScript engine does the same for a page's scripts. Because the compiler sees the real types and values, it can optimize paths a static compiler could only guess at.

## Where you meet it

You meet [[JIT]] compilation in the JVM, in JavaScript engines like V8, in .NET and in PyPy, anywhere a language decides to compile during execution rather than before. It sits opposite [[ahead-of-time]] compilation, which finishes at build time and leaves the runtime little to do. The trade is a slower start and a compiler in the process against better information at compile time, and it is why a server that runs for hours can end up faster than one built entirely ahead of time.

## Related terms

- [[ahead-of-time]]
- [[compiler]]
- [[runtime]]
- [[warm start]]

## Used in

- [64 The compiler and the runtime](/runtime/compiler-and-runtime)
- [68 Execution and shapes](/runtime/execution-and-shapes)
