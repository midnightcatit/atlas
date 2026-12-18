---
tier: working
domain: compilers and runtimes
kind: mechanism
related: [executable, relocation, symbol, plt]
last_reviewed: 2026-12-18
---

The tool that joins object files and libraries into one executable, resolving symbols and fixing up addresses.

## In plain terms

:::plain[In plain terms]
The link step joins separately compiled pieces into one program. Each piece refers to names it does not define, like a function it calls; the step matches every such reference to the definition that provides it and fixes the addresses so everything points at the right place. The result is a finished file the machine can run, with no loose ends.
:::

## A concrete example

Take `main.o` and `util.o`, each with a call to a function `add` it never defines, and a library that does define `add`. The [[linker]] resolves each call to the library's definition, lays out the code and data into one file, and writes out `prog`. Link statically and the library's code is copied in; link dynamically and the file records a reference that is resolved when the program loads. A name with no definition is the well-known "undefined reference" error.

## Where you meet it

You meet the linker in every build: `ld` and `lld` on Linux, the tools behind a compiler's final step, and the flags that choose static or dynamic linking. It is where a missing library turns into an error and where two libraries defining the same name collide. It hands its output to a [[loader]], which maps the file into memory at run time, so the two work as a pair to turn object code into a running program.

## Related terms

- [[executable]]
- [[relocation]]
- [[symbol]]
- [[plt]]

## Used in

- [20 Compilers, linkers, and runtimes](/systems/compilers-and-runtimes)
