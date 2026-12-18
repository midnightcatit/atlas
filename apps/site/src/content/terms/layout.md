---
tier: working
domain: machine learning
kind: concept
related: [tensor, cache line, kernel launch, device memory]
last_reviewed: 2026-12-18
---

The order in which the elements of a tensor sit in memory, which the compiler chooses so the device reads them well.

## In plain terms

:::plain[In plain terms]
Layout is the order in which the elements of a tensor sit in memory. Row-major walks a row before moving to the next, and column-major does the opposite. The choice decides whether a read steps through memory one element after another or leaps around, and a device reads far faster when the data it wants is contiguous.
:::

## A concrete example

A thousand-by-thousand matrix stored row-major has each row contiguous, so summing along a row reads one element after another. Summing down a column steps a thousand elements between each addition, so nearly every read misses the cache and the same sum runs many times slower. Store the matrix transposed, or have the compiler pick the layout that matches the operation, and the column sum becomes as fast as the row sum.

## Where you meet it

You meet layout in machine-learning frameworks like [[XLA]] and TensorFlow, in the difference between C order and Fortran order in a numerical array, and in the tuning of a [[GPU]] kernel, where the layout decides whether threads read memory in a coalesced pattern. The compiler often picks it for you, quietly reshaping a tensor to the order the device prefers. It is a choice you notice only when it is wrong, as a hot loop running far under the bandwidth the hardware promised.

## Related terms

- [[tensor]]
- [[cache line]]
- [[kernel launch]]
- [[device memory]]

## Used in

- [65 XLA and HLO](/runtime/xla-and-hlo)
- [70 Two backends](/runtime/backends-tpu-and-gpu)
