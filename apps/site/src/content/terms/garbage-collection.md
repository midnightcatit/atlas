---
tier: working
domain: compilers and runtimes
kind: mechanism
related: [heap, allocator, memory pool, reference count]
last_reviewed: 2026-12-18
---

Freeing memory automatically, later, in a pause the program does not control. The trade against Rust's ownership is convenience versus determinism.

## In plain terms

:::plain[In plain terms]
Freeing memory automatically is done by a collector that runs later, in a pause the program does not control. The program allocates as it likes and simply drops its references; the collector finds the objects nothing can reach any more and reuses their space. The convenience of never freeing by hand is traded for a pause at a moment you did not choose, which is awkward for anything that must answer on a deadline.
:::

## A concrete example

A service on the JVM with a 4 gigabyte heap uses a generational collector. Most of the time it does short minor collections that pause for a few milliseconds; now and then a major collection can pause for tens or hundreds of milliseconds as it tidies the long-lived objects. Those pauses land in the latency numbers as spikes the program did not schedule, and on a trading path a hundred-millisecond pause is the difference between a filled order and a missed one.

## Where you meet it

You meet [[garbage collection]] in Java, Go, Python, C# and JavaScript, where it is why a program can allocate freely and why latency can spike without warning. A language without it, like Rust, makes you state ownership up front so the compiler can insert the free exactly where the value dies, which removes the pause at the cost of more work in the code. Systems that cannot tolerate a pause either avoid the collector or tune it hard.

## Related terms

- [[heap]]
- [[allocator]]
- [[memory pool]]
- [[reference count]]

## Used in

- [17 Systems programming in C and Rust](/systems/systems-programming)
- [20 Compilers, linkers, and runtimes](/systems/compilers-and-runtimes)
