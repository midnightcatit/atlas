---
tier: deep
domain: hardware
kind: concept
related: [glitch, propagation-delay, finite-state-machine, data-hazard]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

A brief wrong output from a circuit while its inputs change, before the value settles.

## In plain terms

:::plain[In plain terms]
A hazard is a momentary wrong answer. When a circuit's inputs change, the paths through the gates do not all take the same time, so for a few picoseconds the output can show a value that is neither the old one nor the new one. It looks like a thin spike, a glitch, on a wire. If nothing reads the output during that instant, no harm is done. If something does, it can latch the wrong value.
:::

## The idea, more precisely

A static hazard happens when one input changes and the output should stay the same but briefly flips. Take `out = (a AND b) OR (NOT a AND c)` with b and c both 1. The output should be 1 for either value of a, but if the OR gate's two input paths have different delays, one AND term drops to 0 slightly before the other rises to 1, so the OR sees 0 0 for an instant and its output dips. That is a static-1 hazard, and its cure is to add a redundant term, here `(b AND c)`, that stays 1 throughout. A dynamic hazard makes the output change more than once.

## A concrete example

Feed a circuit with a 10 ns input transition and gates with 200 ps of delay per level. A two-level sum-of-products path can show a glitch about 200 ps wide, the difference between the two path delays. On a 3 GHz clock the period is 333 ps, so a 200 ps glitch is comparable to a clock period and easily sampled if the output feeds a [[flip-flop]] directly. The standard fix is to register the output, so the flop samples only after the value has settled. Feeding combinational output into a clock or an asynchronous reset is asking for a glitch to become a state change.

## Where you meet it

You meet combinational hazards in any cheap asynchronous design with no clock, where a glitch on a write-enable can store a wrong value. You meet the pipeline kind in a CPU: a load followed immediately by an instruction that uses the loaded value cannot get it in time, a [[load-use hazard]] that costs a stall even with forwarding. Tools account for these too: a minimal sum-of-products expression can still glitch, so a designer adds a redundant term or trusts a registered boundary.

## What people get wrong

People confuse the two unrelated meanings of the word. A combinational hazard is a transient glitch in a circuit with no memory, while a [[data hazard]] in a pipeline is a need to wait for a value an earlier instruction has not yet written. Others think every glitch is a bug. A glitch that no flip-flop samples is harmless, and the rule is that no glitch may reach an edge-triggered element at the wrong time.

## The first principle

A hazard exists because a circuit has no single notion of now. Logic is a set of gates that respond as fast as they can, and different paths have different lengths, so the output passes through wrong combinations before it settles. A value is only valid once all its inputs have propagated, and the only disciplined way to know when that is, is to sample on a clock edge after the longest path has settled. A hazard is what a circuit looks like to a reader who samples too early.

## Related terms

- [[glitch]]
- [[propagation delay]]
- [[finite state machine]]
- [[data hazard]]

## Used in

- [Combinational logic](/foundations/combinational-logic)
- [Microarchitecture](/foundations/microarchitecture)
