---
tier: working
domain: compilers and runtimes
kind: concept
related: [calling convention, instruction set, linker, executable]
last_reviewed: 2026-12-18
---

Application binary interface: the calling convention and data layout that let separately compiled code work together.

## In plain terms

:::plain[In plain terms]
An [[ABI]] is the set of rules two pieces of compiled code agree on so they can call each other without either seeing the other's source. It says which registers carry which argument, how a return value comes back, how a struct is laid out in memory, and how names are spelled in the final file. Change a rule and code compiled weeks apart no longer links or, worse, runs and reads the wrong bytes.
:::

## A concrete example

On 64-bit x86 the System V ABI passes the first six integer arguments in registers, `rdi`, `rsi`, `rdx`, `rcx`, `r8`, `r9`, and returns in `rax`. A struct holding one `int` and one `char` takes 8 bytes, not 5, because the int sits at offset 0 and the char at offset 4, with padding to keep the size a multiple of the alignment. Compile one file against this layout and another against a packed one, and a function that writes the first field leaves the reader of the second looking at the wrong byte.

## Where you meet it

You meet the ABI whenever you mix languages: a C library called from Rust or Python, a plugin loaded into a host, or a [[syscall]] issued from hand-written assembly. Static and dynamic [[linker|linkers]], the [[instruction set]] a compiler targets, and every shared library on your system rest on it. Debuggers and profilers read the same rules to know where a function's arguments are when it stops.

## Related terms

- [[calling convention]]
- [[instruction set]]
- [[linker]]
- [[executable]]

## Used in

- [10 Instruction set architecture](/foundations/instruction-set-architecture)
- [67 Buffers and the C API](/runtime/buffers-and-the-c-api)
