---
tier: working
domain: compilers and runtimes
kind: mechanism
related: [heap, free list, memory pool, garbage collection]
last_reviewed: 2026-12-18
---

The code that hands out and reclaims heap memory, such as malloc and free, or the machinery behind a language's heap objects.

## In plain terms

:::plain[In plain terms]
The allocator is the part of the runtime that answers "give me a block of memory" and later "take it back". It keeps track of which ranges of the heap are in use and which are free, and hands out a suitable range for each request. A good allocator returns a pointer quickly, wastes little space, and keeps the blocks it hands out close together so the processor's cache stays useful.
:::

## A concrete example

Ask glibc's `malloc` for 16 bytes and it returns a pointer to a 32-byte chunk, because that is its smallest size. Ask for 200 KB and it may call the kernel for fresh pages instead, since large requests come from a different path. A program that allocates and frees a million small blocks a second spends much of its time in the allocator, and a [[bump allocator]], which just advances a pointer and never reuses, can be ten times faster where the pattern allows it.

## Where you meet it

You meet the allocator in `malloc` and `free` in C, `new` and `delete` in C++, and behind every object in Java, Go and Python. A [[memory pool]] or arena is a hand-built allocator for a hot path, and a [[free list]] is the bookkeeping many of them share. Languages with [[garbage collection]] hide the reclaim step. [[GPU]] and trading code often replace the general allocator with one tuned to their access pattern.

## Related terms

- [[heap]]
- [[free list]]
- [[memory pool]]
- [[garbage collection]]

## Used in

- [17 Systems programming in C and Rust](/systems/systems-programming)
