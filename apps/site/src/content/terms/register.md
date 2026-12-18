---
tier: deep
domain: hardware
kind: mechanism
related: [flip-flop, latch, clock, cache]
references:
  - Patterson and Hennessy, Computer Organization and Design
  - Harris and Harris, Digital Design and Computer Architecture
last_reviewed: 2026-12-18
---

A row of flip-flops that stores one word and updates all at once on the clock.

## In plain terms

:::plain[In plain terms]
A register is a row of flip-flops wired to the same clock so they change together, one [[flip-flop]] per bit. A 64-bit machine has 64 flip-flops per register, all latching the new value on the same edge. It is the small, fast scratch space a processor computes in: load a value, add two registers, store one back out. The hardware has only a few dozen, so the code that runs hottest lives entirely inside them.
:::

## The idea, more precisely

A register is a bank of [[flip-flop|flip-flops]] sharing an enable and a clock, so a write moves every bit at the same edge and the value is never half updated. Because it is inside the core, a register read is as fast as the clock, far faster than any [[cache]]. Two roles show up: architectural registers are the ones the [[instruction set]] names, like `rax` or `x1`, and there are only a handful; physical registers are a larger pool the microarchitecture renames onto, so independent uses of one name stop looking dependent. The width of the architectural set is part of the machine's contract.

## A concrete example

x86-64 exposes 16 general-purpose 64-bit registers, plus a stack pointer and a few special ones; AArch64 exposes 31. Reading a register takes a fraction of a nanosecond, a load from L1 cache about 1 ns, and a trip to main memory roughly 100 ns, so keeping a value in a register is about a hundred times cheaper than fetching it again. That gap is why a compiler works hard on [[register allocation]], deciding which values stay in the few registers and which spill to the stack.

## Where you meet it

You meet registers in the assembly a debugger shows you, the `rax`, `rsp` and `rip` of an x86 dump and the `x0` to `x30` of an ARM trace. In a profiler, stalls on the register file point at [[out of order]] limits. On a microcontroller like an ARM Cortex-M the whole state of a program is a handful of registers and a stack pointer, which is why a [[context switch]] there is so cheap.

## What people get wrong

A register is not general storage. It is a fixed, tiny set with hard limits, and a value that does not fit must live in memory and be reloaded. The word is overloaded: a hardware register holding a value is not a [[memory-mapped I/O]] register, which is an address that reaches a device, nor is it a CPU register named in an instruction set. When a datasheet says write to this register, it usually means an address.

## The first principle

A register exists to close the gap between the speed of arithmetic and the speed of memory. Logic can decide an answer in a few hundred picoseconds, but memory is tens to hundreds of times slower, so the machine needs a place to keep operands and results as fast as the logic beside them. Registers are that place, a handful of bits next to the ALU, and the whole [[memory hierarchy]] above exists to keep that file fed.

## Related terms

- [[flip-flop]]
- [[latch]]
- [[clock]]
- [[cache]]

## Used in

- [Instruction set architecture](/foundations/instruction-set-architecture)
- [Sequential logic](/foundations/sequential-logic)
- [Microarchitecture](/foundations/microarchitecture)
