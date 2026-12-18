---
title: Follow the click
last_reviewed: 2026-12-18
references:
  - Jerome H. Saltzer and M. Frans Kaashoek, Principles of Computer System Design
  - W. Richard Stevens, TCP/IP Illustrated, Volume 1
  - Michael Kerrisk, The Linux Programming Interface
  - Martin Kleppmann, Designing Data-Intensive Applications
  - Ulrich Drepper, What Every Programmer Should Know About Memory
---

A buyer clicks Buy once. The browser receives an event, and that same click is then a request, a packet, a system call, a row, an instruction, and a voltage. This journey follows the one object down through every layer, so each module can say where it is.

:::plain[In plain terms]
You click Buy. That is one event in one browser, but the order cannot happen until the event has been carried through a chain of machines and programs. The click becomes a request, the request becomes packets, the packets wake a server, the server runs a rule, the rule reads a cache and a database, and the database read is instructions on a chip and gates on a wire. Follow one click and the separate subjects stop being separate.
:::

## The click at every layer

:::figure[diagram]

The graph is the click's route, one station per layer. Each box opens the module that explains that layer, and the list below the journey does the same in reading order.

At the browser, the click is an event and a handler, a short program that decides what was asked and starts a request. On the network it is not a click at all: it is packets, addressed to a server, carried by DNS, [[TCP]] and [[TLS]] before the server sees anything. At the server it is a process the kernel wakes and a socket the kernel fills. In the service it is an identity to check and a rule to apply. The cache answers whether the click needs the database at all. The database turns it into a row, a page, and an index lookup that ends at a disk. Under the query it is instructions, registers, and cache lines. Under all of it, it is gates switching at a clock.

## The same click on the shared stack

:::figure[stack]

The click touches every rung because the request is not one layer's work. A database read is a network round trip to a process that faults pages, and a [[page fault]] is a trip to the hardware underneath. The lit rungs are the ones the click cannot avoid; the rest are where it waits.

## Where the click waits

:::figure[sequence]

Read the sequence as a relay. The handler cannot send until the browser has an address, and the request cannot arrive until the handshake finishes. The service cannot answer until it has checked the identity and read the state it needs. Each step is small, and the sum is what the buyer feels.

:::figure[latency]

Three bars dominate, and none of them is the business rule itself. The name lookup is a cold cost, the network round trips are geography and protocol, and the database read is the one the service controls. The cache exists to remove the database bar, and the index exists to shorten it when the cache misses.

## One object, seventy subjects

The point of the thread is not that the layers are the same. They are not. The point is that the same click is present in each one, in that layer's own terms, and a reader can hold one object instead of seventy. When a module says the click is a row, the row is still the click. When it says the click is a gate, the gate is still the click.

Read the stations in order for the whole path, or open one station when a module uses a word you cannot place. The click is the same object either way.
