---
tier: working
domain: hardware
kind: concept
related: [instruction set, abi, risc, cisc]
last_reviewed: 2026-12-18
---

[[instruction set|Instruction set]] architecture: the programmer-visible contract of a processor.

## In plain terms

:::plain[In plain terms]
The instruction set architecture is the contract a processor offers to the software that runs on it. It lists the instructions, the registers, the [[memory model]], and how the machine behaves, without saying how any of it is built inside. Two processors of very different designs can share one contract, so the same program runs on both, which is what lets a compiler target a family rather than a single chip.
:::

## A concrete example

The x86-64 contract says a 64-bit machine has registers named `rax`, `rbx` and so on, a stack that grows down, and a set of instructions for arithmetic, loads and branches. A compiler emits code against that contract, and any chip that honours it can run the code, whether the chip inside is small and in-order or large and out-of-order. ARM is a different contract with different instructions, so the same program must be compiled again for it.

## Where you meet it

You meet the [[ISA]] at the boundary between software and hardware: the [[instruction set|instruction set]] a compiler targets, the manual a chip publishes, and the reason a binary built for one [[ISA]] does not run on another. Above it sits the [[abi]], the calling convention and data layout that let separately compiled pieces link, and below it sit the microarchitecture choices, reduced or complex, that the contract deliberately leaves open. The contract is stable for decades even as the chips under it change every year.

## Related terms

- [[instruction set]]
- [[abi]]
- [[risc]]
- [[cisc]]

## Used in

- [10 Instruction set architecture](/foundations/instruction-set-architecture)
