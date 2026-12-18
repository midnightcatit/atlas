---
tier: working
domain: machine learning
kind: mechanism
platform: XLA
related: [compiler, intermediate representation, jit, pjrt]
last_reviewed: 2026-12-18
---

The compiler behind JAX and parts of TensorFlow: it lowers a model graph, optimizes it, and emits a program for one device.

## In plain terms

:::plain[In plain terms]
[[XLA]] is a compiler for machine-learning computations. A framework hands it a graph of tensor operations, and XLA lowers that graph to an intermediate form, optimizes it, and emits a program for the target device, whether a CPU, [[GPU]] or [[TPU]]. It can fuse many small operations into one kernel, so the work runs with less overhead and less traffic to memory.
:::

## A concrete example

A model does an add, then a multiply, then a relu, each as a separate operation with its own [[kernel launch|kernel launch]] and memory round trip. XLA fuses them into one kernel that reads the inputs once, does all three steps in registers, and writes the result once. On a GPU where each launch costs microseconds and memory traffic dominates, that fusion turns three passes over a large array into one, cutting both time and energy.

## Where you meet it

You meet XLA behind JAX, which compiles through it by default, behind TensorFlow's XLA option, and on the XLA path in PyTorch. It targets CPUs, NVIDIA GPUs through a plugin, and Google TPUs. Its [[intermediate representation]] is called [[HLO]], and errors from JAX often name an HLO operation.

## Related terms

- [[compiler]]
- [[intermediate representation]]
- [[jit]]
- [[pjrt]]

## Used in

No module or design uses this term yet.
