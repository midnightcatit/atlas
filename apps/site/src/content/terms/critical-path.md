---
tier: deep
domain: hardware
kind: concept
related: [slack, propagation-delay, pipeline, clock]
references:
  - Hennessy and Patterson, Computer Architecture: A Quantitative Approach
  - Harris and Harris, Digital Design and Computer Architecture
last_reviewed: 2026-12-18
---

The slowest chain of logic between two storage points. It sets the fastest the circuit can run.

## In plain terms

:::plain[In plain terms]
In a circuit there are many paths a signal can take from one [[flip-flop]] to the next, and they are not all the same length. The critical path is the longest one, the chain of gates that takes the most time to settle. Because the clock has to wait for the slowest path before the next edge, the critical path decides the top speed of the whole design. Make it shorter and the chip can run faster; leave it long and nothing else matters.
:::

## The idea, more precisely

Between any two [[flip-flop|flip-flops]] is a cloud of combinational logic, and the delay through it depends on which input changed and which output is observed. The critical path is the maximum of the total [[propagation delay]] over all such paths, from the launch flop's output through every gate and wire to the capture flop's input. The timing tool finds it by walking the graph of cells and nets and summing delays, and reports the path with the worst [[slack]]. Depth, the number of gates in series, usually dominates.

## A concrete example

Consider a 32-bit adder. A ripple-carry version has a critical path of about 32 full-adder delays, since the carry has to reach the top bit, a couple of hundred picoseconds on a modern process. A carry-lookahead version computes the carries with a tree, so its critical path is closer to log2(32), about 5 levels, several times shorter. On a 3 GHz clock the period is 333 ps, and the ripple adder would fail while the tree adder passes with room. That change, from linear depth to logarithmic depth, is why real ALUs use tree adders.

## Where you meet it

You meet the critical path whenever a design fails timing and someone has to find the longest chain and shorten it. In an [[FPGA]] the timing report usually shows a wide adder, comparator or memory decoder near the top. In a CPU, the critical path through the [[pipeline]] sets the clock: a long chain in the execute stage forces the designer to split it across two cycles. At the software level the same idea appears in a long dependency chain of arithmetic, where each step waits on the last.

## What people get wrong

The critical path is not fixed; it depends on the inputs and on the process, voltage and temperature corner. People also confuse it with the longest wire or the most gates, when what counts is the delay, and a short wire to a heavily loaded gate can be slower than a long wire to a light one. And shortening it is not always about fewer gates: a wider, shallower structure often beats a narrow, deep one.

## The first principle

The critical path exists because the clock gives a fixed beat and the logic between two beats has a fixed cost. The circuit cannot run faster than its slowest chain, the same way a relay team cannot beat its slowest leg. So speed is not a property you add at the end; it is set by the deepest dependency in the design. Latency is the length of the longest chain of things that must happen in order, and every speedup shortens or breaks that chain.

## Related terms

- [[slack]]
- [[propagation delay]]
- [[pipeline]]
- [[clock]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Arithmetic circuits](/foundations/arithmetic-circuits)
- [Microarchitecture](/foundations/microarchitecture)
