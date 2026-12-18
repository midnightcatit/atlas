---
tier: deep
domain: hardware
kind: concept
related: [flip-flop, register, clock, hazard]
references:
  - Harris and Harris, Digital Design and Computer Architecture
  - Patterson and Hennessy, Computer Organization and Design
last_reviewed: 2026-12-18
---

A circuit with a fixed set of states that moves between them based on inputs, with the current state held in flip-flops.

## In plain terms

:::plain[In plain terms]
A [[finite state machine]] is a circuit that is always in one of a fixed number of states. On each clock it looks at its inputs and its current state, decides what to do, and moves to a new state. A traffic light is the picture: red, then green, then amber, then back to red, on a timer, with a button that can change the order. The machine remembers its current state in flip-flops and everything it does follows from that state.
:::

## The idea, more precisely

An FSM has three parts. The next-state logic is combinational: it takes the current state and the inputs and computes the state to move to. The state register holds the current state, one [[flip-flop]] per state bit, updated on the [[clock]]. The output logic produces the outputs, either from the state alone (a Moore machine) or from the state and the inputs together (a Mealy machine). Because the state is a fixed-width register, the machine has at most 2 to the n states for n bits, which is where the name comes from. Drawing it as a graph, circles for states and arrows for transitions, is the standard way to design one.

## A concrete example

A simple vending machine has states idle, has-coins and dispensing. In idle it waits for a coin; in has-coins it waits for the selection or more coins; in dispensing it releases the item for one clock and returns to idle. Two state bits hold three states, and the next-state logic is a small [[truth table]], maybe a dozen gates. The same shape scales up: a [[TCP]] connection is an FSM with eleven states and a large transition table, and the protocol lives in the next-state logic that decides, from the current state and the incoming flags, where to go next.

## Where you meet it

Every protocol handler, bus controller and control unit is an FSM. A memory controller sequences open, read and close as states; a USB device walks enumeration states; a network interface runs the Ethernet link states. In software the same idea appears as an explicit state machine in a parser, a [[workflow engine]] such as Temporal, or the state enum of an order in a match engine, moving from new to live to filled or cancelled.

## What people get wrong

People often write an FSM as nested `if` statements and call it done, then find it has states the designer never intended, because an unhandled combination left the state bits somewhere unexpected. The fix is an explicit default in the next-state logic and a reset into a known start state. Others confuse the FSM with its implementation: a state machine is the behaviour, the table of transitions, and it can be built in gates or as a `switch`.

## The first principle

A finite state machine exists because most useful control is not a single decision but a sequence of them, where what happens next depends on where you are now. Rather than wire a separate circuit for every situation, you name the situations as states and write the rules for moving between them. Sequencing, the and then, is captured by a finite memory plus a table, so once you see a behaviour as states and transitions you can check it for missed cases.

## Related terms

- [[flip-flop]]
- [[register]]
- [[clock]]
- [[hazard]]

## Used in

- [Sequential logic](/foundations/sequential-logic)
- [Microarchitecture](/foundations/microarchitecture)
