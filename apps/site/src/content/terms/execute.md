---
tier: working
domain: hardware
kind: mechanism
related: [pipeline, hardware pipeline, register, operand forwarding]
last_reviewed: 2026-12-18
---

The pipeline stage that does the arithmetic or logic, and works out the address for a load or store.

## In plain terms

:::plain[In plain terms]
Execute is the stage of a processor pipeline where the instruction is actually carried out. The earlier stages fetched it and decoded what it means; here the arithmetic unit adds or compares, or the logic unit works out the address a load or store will use. It is one link in a chain, so a different instruction is being executed every cycle while others are being fetched or written back.
:::

## A concrete example

In a classic five-stage pipeline, an instruction moves through fetch, decode, execute, memory and [[write-back]]. In the execute stage the arithmetic unit adds two registers or compares them, and for a load it computes the address by adding a base register to the offset from the instruction. The next stage then reads memory at that address. Because stages overlap, five instructions can be in flight at once, one per stage.

## Where you meet it

You meet the execute stage in any account of how a CPU runs code, and in the reasons a pipeline stalls: an instruction may wait in execute for an operand a previous one has not produced yet. Faster designs add several execute units so more than one instruction can issue per cycle, and they forward results straight from one unit to the next to avoid a wait. It is the arithmetic heart of the machine, and the stage most of the pipeline exists to feed.

## Related terms

- [[pipeline]]
- [[hardware pipeline]]
- [[register]]
- [[operand forwarding]]

## Used in

- [11 Microarchitecture](/foundations/microarchitecture)
