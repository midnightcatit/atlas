---
tier: working
domain: hardware
kind: mechanism
related: [ilp, simt, ipc, cpi]
last_reviewed: 2026-12-18
---

Single instruction, multiple data: one instruction that operates on a whole vector of values at once.

## In plain terms

:::plain[In plain terms]
[[SIMD]] is a way for one instruction to work on several values at the same time. Instead of adding two numbers, an instruction adds two vectors of, say, eight numbers, giving eight sums in one step. The values must be lined up in wide registers, which is why SIMD is also called vector processing. It is how a CPU does the same arithmetic on many pixels, samples or numbers for the price of one.
:::

## A concrete example

Adding two arrays of 1,000 floats one at a time takes about 1,000 add instructions. With AVX registers, each 256-bit instruction adds eight floats at once, so the loop takes about 125 iterations, close to an eightfold speedup when memory is not the bottleneck. A library such as NumPy or a BLAS routine gets much of its speed from doing exactly this under the hood.

## Where you meet it

You meet SIMD in every modern CPU: the SSE, AVX and NEON instruction sets, exposed in C through intrinsics and used by libraries such as NumPy, BLAS, and image and video codecs. Compilers auto-vectorize simple loops, which is why removing branches from a loop can make code several times faster. [[GPU]] threads take the same idea to thousands of lanes at once.

## Related terms

- [[ilp]]
- [[simt]]
- [[ipc]]
- [[cpi]]

## Used in

- [AI: a prompt to a token: Vector store](/journeys/inference/vector-store)
- [Performance engineering](/systems/performance-engineering)
