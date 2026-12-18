---
tier: working
domain: compilers and runtimes
related: [linker, isa, symbol, relocation]
last_reviewed: 2026-12-18
---

A program in a form a machine can run, after the compiler has translated it and the [[linker]] has finished.

## In plain terms

:::plain[In plain terms]
An executable is a program in a runnable form. The compiler has turned the source into machine instructions, and the linker has joined those pieces and pointed every call at the right place, leaving a file that carries the instructions, the data, and enough notes for the operating system to load it into memory and start it. It is the finished article the build produces.
:::

## A concrete example

On Linux the file is usually an ELF; on Windows it is a PE. Running `ldd hello` on a dynamic build lists the shared libraries it will need at run time, such as `libc`, so the file itself is small and depends on the system for the rest. Build the same program statically and the file grows to about 12 megabytes for a small Go binary but needs nothing else, which is why container images often ship a static executable.

## Where you meet it

You meet executables every time you run a program, and in the details of a build: the [[linker]] writes one, `file` and `objdump` inspect it, and a [[loader]] in the kernel or the runtime maps it into memory. The instructions inside target a particular [[instruction set]], so an executable built for one kind of processor will not run on another without a rebuild or a translation layer.

## Related terms

- [[linker]]
- [[isa]]
- [[symbol]]
- [[relocation]]

## Used in

- [64 The compiler and the runtime](/runtime/compiler-and-runtime)
- [65 XLA and HLO](/runtime/xla-and-hlo)
- [68 Execution and shapes](/runtime/execution-and-shapes)
