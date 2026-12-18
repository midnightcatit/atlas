---
tier: deep
domain: hardware
kind: mechanism
related: [critical-path, flip-flop, register, data-hazard]
references:
  - Patterson and Hennessy, Computer Organization and Design
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
last_reviewed: 2026-12-18
---

Splitting work into stages separated by registers, so several operations are in flight at once and one finishes per clock.

## In plain terms

:::plain[In plain terms]
A pipeline is an assembly line for work. Instead of finishing one instruction before starting the next, the machine breaks the job into steps and keeps several instructions at different steps at once. One is fetched, another decoded, another executed, another writing its result. Each clock every stage advances, so one instruction finishes per tick even though each took several ticks to get through. It raises how many finish per second without making any single one faster.
:::

## The idea, more precisely

A pipeline puts a [[register]] between each stage, so the stages work in parallel on different instructions. The steady-state rate is one instruction per clock, set by the slowest stage, not the sum of all stages. The catch is that instructions now interfere. A later instruction may need a value an earlier one has not written yet, a [[data hazard]], and the hardware forwards the value from a later stage or stalls. A branch makes the next instruction unknown until it resolves, a [[control hazard]], and the hardware guesses with [[branch prediction]] to keep fetching. Depth is the lever: a deeper pipeline raises the clock but makes every hazard and misprediction cost more to unwind.

## A concrete example

A classic five-stage [[RISC]] pipeline is fetch, decode, execute, memory and [[write-back]], so an instruction takes five cycles from start to finish but one retires per cycle, giving five instructions in five cycles instead of one. If the execute stage adds two numbers in 200 ps, the clock can run near 5 GHz as long as every stage is balanced to that depth. A [[load-use hazard]], where the next instruction needs a value still being fetched, costs one or two stalled cycles even with forwarding. A mispredicted branch on a twenty-stage pipeline throws away up to twenty cycles.

## Where you meet it

Every modern CPU is pipelined: an Intel or AMD core runs a pipeline more than a dozen stages deep, and a phone core balances depth against power. The same idea reaches into software. A network card pipelines packet processing so receive, parse and forward overlap. A database pipelines query stages so the next row is read while the current one is joined. A web server pipelines requests with async I/O. The hardware and software versions are the same idea: overlap the stages, keep every unit busy.

## What people get wrong

A pipeline does not reduce the latency of one instruction; it raises throughput. An instruction through five stages still takes five cycles, and adding stages can make one instruction slower, not faster. People also think more stages always means more speed, but past a point the hazard and misprediction penalties eat the gain. And a pipeline is not the same as [[out of order]] execution: an [[in-order]] pipeline still runs instructions in program order.

## The first principle

A pipeline exists because the parts of a job use different resources at different times, so running one job at a time leaves most of the machine idle. If fetch, decode and execute each take a cycle but use different hardware, then keeping all three busy on three instructions turns a three-cycle job into a one-cycle throughput. Latency and throughput are different, and you can trade the first for the second by overlapping work: the assembly line is slow for one car but fast for a thousand.

## Related terms

- [[critical path]]
- [[flip-flop]]
- [[register]]
- [[data hazard]]

## Used in

- [Microarchitecture](/foundations/microarchitecture)
- [Instruction set architecture](/foundations/instruction-set-architecture)
